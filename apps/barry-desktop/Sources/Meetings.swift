import Foundation
import AVFoundation
import ScreenCaptureKit
import CoreMedia

// MARK: - Barry Meetings: capture, files and ElevenLabs speech-to-text
//
// The microphone (AVAudioEngine) and, for online calls, the computer's audio (ScreenCaptureKit, so the
// other people on Zoom, Teams or Meet are heard too) are mixed into one 16 kHz mono track. It's written to
// ~/Library/Application Support/Barry/Meetings/<id>.wav as it records, and streamed to the web view in
// 100 ms chunks for the live transcript (ElevenLabs Scribe realtime). After the meeting the whole file
// goes to ElevenLabs batch speech-to-text with diarization, which separates the speakers.
// The ElevenLabs key never reaches the web view: it gets a single-use token for the live socket.

/// Reports how much of an upload has been sent (0…1), at most once per percent.
final class UploadProgress: NSObject, URLSessionTaskDelegate {
    private let report: (Double) -> Void
    private var last = -1.0
    init(_ report: @escaping (Double) -> Void) { self.report = report }
    func urlSession(_ session: URLSession, task: URLSessionTask, didSendBodyData bytesSent: Int64, totalBytesSent: Int64, totalBytesExpectedToSend: Int64) {
        guard totalBytesExpectedToSend > 0 else { return }
        let f = min(1, Double(totalBytesSent) / Double(totalBytesExpectedToSend))
        if f - last >= 0.01 || f >= 1 { last = f; report(f) }
    }
}

final class MeetingRecorder: NSObject, SCStreamOutput, SCStreamDelegate {
    static let shared = MeetingRecorder()
    /// Events for the web view: chunk (base64 PCM + level), warning.
    var onEvent: (([String: Any]) -> Void)?

    static let rate = 16000.0
    static var dir: URL {
        let d = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Barry/Meetings")
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static func safe(_ id: String) -> String { String(id.filter { $0.isLetter || $0.isNumber || $0 == "-" || $0 == "_" }.prefix(80)) }
    static func file(_ id: String) -> URL { dir.appendingPathComponent("\(safe(id)).wav") }
    /// Who was talking, for call recordings: one character per 100 ms. "1" the microphone was louder
    /// (the person using Barry), "2" the call audio was (the others), "0" quiet. Used after the meeting
    /// to tell which of the transcript's speakers is you.
    static func whoFile(_ id: String) -> URL { dir.appendingPathComponent("\(safe(id)).who") }

    private let engine = AVAudioEngine()
    private var converter: AVAudioConverter?
    private let outFormat = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: MeetingRecorder.rate, channels: 1, interleaved: false)!
    private var stream: SCStream?
    private let q = DispatchQueue(label: "barry.meetings")
    private var mic: [Float] = [], sys: [Float] = []
    private var handle: FileHandle?
    private var samples = 0
    private var timer: DispatchSourceTimer?
    private(set) var id: String?
    private var paused = false
    private var systemOn = false
    private var who: [UInt8] = []

    var recording: Bool { id != nil }
    /// Seconds recorded so far (pauses don't count), for the menu bar timer.
    var seconds: Double { q.sync { Double(samples) / Self.rate } }
    var isPaused: Bool { q.sync { paused } }

    // MARK: start / pause / stop

    func start(id rawId: String, system: Bool) async -> [String: Any] {
        let id = Self.safe(rawId)
        guard !id.isEmpty else { return ["ok": false, "message": "Missing meeting id."] }
        if self.id != nil { return ["ok": false, "message": "A meeting is already being transcribed."] }
        let granted: Bool = await withCheckedContinuation { c in AVCaptureDevice.requestAccess(for: .audio) { c.resume(returning: $0) } }
        guard granted else {
            return ["ok": false, "code": "mic_denied", "message": "Barry can't use your microphone. Allow it in System Settings › Privacy & Security › Microphone."]
        }
        let url = Self.file(id)
        FileManager.default.createFile(atPath: url.path, contents: Self.wavHeader(dataBytes: 0))
        guard let h = try? FileHandle(forWritingTo: url) else { return ["ok": false, "message": "Couldn't create the recording file."] }
        h.seekToEndOfFile()
        q.sync { handle = h; samples = 0; mic = []; sys = []; who = []; paused = false }
        self.id = id

        let input = engine.inputNode
        let inFmt = input.outputFormat(forBus: 0)
        guard inFmt.sampleRate > 0, let conv = AVAudioConverter(from: inFmt, to: outFormat) else {
            stopAll(); return ["ok": false, "message": "No microphone found."]
        }
        converter = conv
        input.installTap(onBus: 0, bufferSize: 4096, format: inFmt) { [weak self] buf, _ in self?.micIn(buf) }
        do { try engine.start() } catch {
            stopAll(); return ["ok": false, "message": "Couldn't start the microphone: \(error.localizedDescription)"]
        }

        var note = ""
        systemOn = false
        if system {
            do { try await startSystemAudio(); systemOn = true }
            catch { note = "Recording your microphone only. To include the other people on the call, allow Barry in System Settings › Privacy & Security › Screen & System Audio Recording, then start again." }
        }

        let t = DispatchSource.makeTimerSource(queue: q)
        t.schedule(deadline: .now() + 0.1, repeating: 0.1)
        t.setEventHandler { [weak self] in self?.flush(final: false) }
        t.resume()
        timer = t
        return ["ok": true, "system": systemOn, "note": note]
    }

    func setPaused(_ p: Bool) { q.async { self.paused = p; if p { self.mic = []; self.sys = [] } } }

    func stop() async -> [String: Any] {
        guard let id else { return ["ok": false, "message": "Nothing is being recorded."] }
        timer?.cancel(); timer = nil
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
        if let s = stream { try? await s.stopCapture() }
        stream = nil
        let seconds: Double = q.sync {
            flush(final: true)
            let dataBytes = samples * 2
            if let h = handle { h.seek(toFileOffset: 0); h.write(Self.wavHeader(dataBytes: dataBytes)); try? h.close() }
            handle = nil
            if who.contains(0x31) { try? Data(who).write(to: Self.whoFile(id)) }
            who = []
            return Double(samples) / Self.rate
        }
        self.id = nil
        return ["ok": true, "id": id, "seconds": seconds]
    }

    private func stopAll() {
        timer?.cancel(); timer = nil
        engine.inputNode.removeTap(onBus: 0); engine.stop()
        q.sync { try? handle?.close(); handle = nil }
        id = nil
    }

    // MARK: audio in

    private func micIn(_ buf: AVAudioPCMBuffer) {
        guard let conv = converter else { return }
        let cap = AVAudioFrameCount(Double(buf.frameLength) * Self.rate / buf.format.sampleRate + 64)
        guard let out = AVAudioPCMBuffer(pcmFormat: outFormat, frameCapacity: cap) else { return }
        var fed = false
        var err: NSError?
        conv.convert(to: out, error: &err) { _, status in
            if fed { status.pointee = .noDataNow; return nil }
            fed = true; status.pointee = .haveData; return buf
        }
        guard err == nil, let ch = out.floatChannelData else { return }
        let arr = Array(UnsafeBufferPointer(start: ch[0], count: Int(out.frameLength)))
        q.async { if !self.paused { self.mic.append(contentsOf: arr) } }
    }

    private func startSystemAudio() async throws {
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
        guard let display = content.displays.first else { throw NSError(domain: "Barry", code: 1) }
        let filter = SCContentFilter(display: display, excludingApplications: [], exceptingWindows: [])
        let cfg = SCStreamConfiguration()
        cfg.capturesAudio = true
        cfg.sampleRate = Int(Self.rate)
        cfg.channelCount = 1
        cfg.excludesCurrentProcessAudio = true
        cfg.width = 2; cfg.height = 2
        cfg.minimumFrameInterval = CMTime(value: 1, timescale: 1)
        cfg.queueDepth = 5
        let s = SCStream(filter: filter, configuration: cfg, delegate: self)
        try s.addStreamOutput(self, type: .audio, sampleHandlerQueue: q)
        try await s.startCapture()
        stream = s
    }

    // ScreenCaptureKit calls this on `q`.
    func stream(_ stream: SCStream, didOutputSampleBuffer sb: CMSampleBuffer, of type: SCStreamOutputType) {
        guard type == .audio, !paused, sb.isValid else { return }
        var abl = AudioBufferList()
        var block: CMBlockBuffer?
        let st = CMSampleBufferGetAudioBufferListWithRetainedBlockBuffer(sb, bufferListSizeNeededOut: nil, bufferListOut: &abl,
            bufferListSize: MemoryLayout<AudioBufferList>.size, blockBufferAllocator: nil, blockBufferMemoryAllocator: nil, flags: 0, blockBufferOut: &block)
        guard st == noErr, let data = abl.mBuffers.mData else { return }
        let n = Int(abl.mBuffers.mDataByteSize) / MemoryLayout<Float>.size
        sys.append(contentsOf: UnsafeBufferPointer(start: data.bindMemory(to: Float.self, capacity: n), count: n))
    }

    func stream(_ stream: SCStream, didStopWithError error: Error) {
        systemOn = false
        onEvent?(["type": "warning", "message": "Computer audio stopped. Barry keeps recording your microphone."])
    }

    // MARK: mix, write, stream (on `q`)

    private func flush(final: Bool) {
        if sys.count > Int(Self.rate) * 2 { sys.removeFirst(sys.count - Int(Self.rate)) } // don't let a lagging stream drift
        let n = mic.isEmpty ? sys.count : mic.count
        guard n > 0 else { return }
        var pcm = Data(count: n * 2)
        var sum: Float = 0, micSum: Float = 0, sysSum: Float = 0
        pcm.withUnsafeMutableBytes { (raw: UnsafeMutableRawBufferPointer) in
            let p = raw.bindMemory(to: Int16.self)
            for i in 0..<n {
                let a = i < mic.count ? mic[i] : 0, b = i < sys.count ? sys[i] : 0
                micSum += a * a; sysSum += b * b
                let v = max(-1, min(1, a + b))
                sum += v * v
                p[i] = Int16(v * 32767).littleEndian
            }
        }
        if systemOn {
            // One mark per 100 ms of the recording: whose audio was louder in this stretch.
            let micRms = sqrt(micSum / Float(n)), sysRms = sqrt(sysSum / Float(n))
            let mark: UInt8 = micRms > 0.012 && micRms > sysRms * 1.3 ? 0x31 : sysRms > 0.012 ? 0x32 : 0x30
            let due = (samples + n) / 1600
            while who.count < due { who.append(mark) }
        }
        mic.removeFirst(min(n, mic.count)); sys.removeFirst(min(n, sys.count))
        handle?.write(pcm)
        samples += n
        let db = 20 * log10(max(sqrt(sum / Float(n)), 1e-6))
        let level = max(0, min(1, (db + 52) / 40))   // about -52 dB (room noise) is 0, -12 dB (loud speech) is 1
        // Only the level and the time go to the app: the audio is transcribed from the file after the meeting.
        if !final { onEvent?(["type": "chunk", "level": level, "seconds": Double(samples) / Self.rate]) }
    }

    // MARK: files

    /// A recording cut off before Stop (Barry quit or crashed) keeps its audio but its header still
    /// says it's empty. Rewrite the header from the file's real size; returns the length in seconds.
    @discardableResult
    static func repairHeader(_ url: URL) -> Double {
        guard let size = (try? FileManager.default.attributesOfItem(atPath: url.path))?[.size] as? Int, size > 44 else { return 0 }
        let dataBytes = (size - 44) & ~1
        if let h = try? FileHandle(forUpdating: url) {
            h.seek(toFileOffset: 40)
            let stored = h.readData(ofLength: 4).withUnsafeBytes { $0.count == 4 ? Int($0.loadUnaligned(as: UInt32.self).littleEndian) : -1 }
            if stored != dataBytes { h.seek(toFileOffset: 0); h.write(wavHeader(dataBytes: dataBytes)) }
            try? h.close()
        }
        return Double(dataBytes / 2) / rate
    }

    static func wavHeader(dataBytes: Int) -> Data {
        var d = Data()
        func u32(_ v: UInt32) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 4)) }
        func u16(_ v: UInt16) { var x = v.littleEndian; d.append(Data(bytes: &x, count: 2)) }
        d.append("RIFF".data(using: .ascii)!); u32(UInt32(36 + dataBytes)); d.append("WAVE".data(using: .ascii)!)
        d.append("fmt ".data(using: .ascii)!); u32(16); u16(1); u16(1); u32(UInt32(rate)); u32(UInt32(rate) * 2); u16(2); u16(16)
        d.append("data".data(using: .ascii)!); u32(UInt32(dataBytes))
        return d
    }

    /// A short clip (for hearing a speaker before naming them), as a base64 WAV.
    static func clip(id: String, start: Double, end: Double) -> [String: Any] {
        let url = file(id)
        guard let h = try? FileHandle(forReadingFrom: url) else { return ["ok": false, "message": "The recording isn't on this Mac."] }
        defer { try? h.close() }
        let total = Int(h.seekToEndOfFile())
        let s0 = max(0, Int(start * rate)), s1 = max(s0, Int(min(end, start + 30) * rate))
        let off = 44 + s0 * 2, len = min((s1 - s0) * 2, max(0, total - off))
        guard len > 0 else { return ["ok": false, "message": "That part of the recording is empty."] }
        h.seek(toFileOffset: UInt64(off))
        let data = h.readData(ofLength: len)
        var wav = wavHeader(dataBytes: data.count); wav.append(data)
        return ["ok": true, "wav": wav.base64EncodedString()]
    }

    static func delete(id: String) { try? FileManager.default.removeItem(at: file(id)); try? FileManager.default.removeItem(at: whoFile(id)) }

    // MARK: voice samples
    // A few seconds of a known person's speech, cut from a meeting they were named in. Sent ahead of a new
    // meeting's audio so ElevenLabs' speaker separation can put each sample with the matching speaker.

    static var voiceDir: URL {
        let d = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Barry/Voices")
        try? FileManager.default.createDirectory(at: d, withIntermediateDirectories: true)
        return d
    }
    static func voiceFile(_ vid: String) -> URL { voiceDir.appendingPathComponent("\(safe(vid)).wav") }
    static let sampleMax = 12.0

    /// Joins the given stretches of a recording (up to 12 s), evens out the loudness and saves it as this voice's sample.
    static func saveVoiceSample(voice: String, meeting: String, ranges: [[Double]]) -> [String: Any] {
        let v = safe(voice); guard !v.isEmpty else { return ["ok": false, "message": "Missing voice."] }
        guard let h = try? FileHandle(forReadingFrom: file(meeting)) else { return ["ok": false, "message": "The recording isn't on this Mac."] }
        defer { try? h.close() }
        let total = Int(h.seekToEndOfFile())
        var pcm: [Int16] = []
        let gap = [Int16](repeating: 0, count: Int(rate * 0.2))
        for r in ranges where r.count == 2 && r[1] > r[0] {
            let room = Int(sampleMax * rate) - pcm.count; if room <= 0 { break }
            let s0 = max(0, Int(r[0] * rate)), n = min(Int((r[1] - r[0]) * rate), room)
            let off = 44 + s0 * 2, len = min(n * 2, max(0, total - off)); if len <= 0 { continue }
            h.seek(toFileOffset: UInt64(off))
            let d = h.readData(ofLength: len)
            if !pcm.isEmpty { pcm += gap }
            d.withUnsafeBytes { raw in pcm += raw.bindMemory(to: Int16.self).map { Int16(littleEndian: $0) } }
        }
        guard pcm.count >= Int(rate * 2) else { return ["ok": false, "message": "Not enough clear speech for a voice sample."] }
        var sq = 0.0, peak = 1.0
        for x in pcm { let f = Double(x); sq += f * f; peak = max(peak, abs(f)) }
        let rms = sqrt(sq / Double(pcm.count)), gain = min(3200 / max(rms, 1), 30000 / peak, 8)
        var out = wavHeader(dataBytes: pcm.count * 2)
        out.reserveCapacity(44 + pcm.count * 2)
        for x in pcm { var y = Int16(max(-32767, min(32767, Double(x) * gain))).littleEndian; out.append(Data(bytes: &y, count: 2)) }
        do { try out.write(to: voiceFile(v)) } catch { return ["ok": false, "message": "Couldn't save the voice sample."] }
        return ["ok": true, "seconds": Double(pcm.count) / rate]
    }
    /// The sample as a base64 WAV, to play it in Settings.
    static func voiceSample(voice: String) -> [String: Any] {
        guard let d = try? Data(contentsOf: voiceFile(voice)), d.count > 44 else { return ["ok": false] }
        return ["ok": true, "wav": d.base64EncodedString(), "seconds": Double((d.count - 44) / 2) / rate]
    }
    static func voiceSamples() -> [String] {
        ((try? FileManager.default.contentsOfDirectory(atPath: voiceDir.path)) ?? []).filter { $0.hasSuffix(".wav") }.map { String($0.dropLast(4)) }
    }
    static func deleteVoiceSample(voice: String) { try? FileManager.default.removeItem(at: voiceFile(voice)) }

    // MARK: ElevenLabs

    static let api = "https://api.elevenlabs.io/v1"
    static func key() -> String? { Providers.key("elevenlabs") }
    static let noKey: [String: Any] = ["ok": false, "code": "no_key", "message": "Add an ElevenLabs API key in Settings › AI models to transcribe meetings."]

    /// A single-use token for the realtime socket (expires after 15 minutes, used once).
    static func token() async -> [String: Any] {
        guard let k = key() else { return noKey }
        var r = URLRequest(url: URL(string: "\(api)/single-use-token/realtime_scribe")!)
        r.httpMethod = "POST"; r.setValue(k, forHTTPHeaderField: "xi-api-key"); r.timeoutInterval = 20
        do {
            let (d, resp) = try await URLSession.shared.data(for: r)
            let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
            let o = (try? JSONSerialization.jsonObject(with: d) as? [String: Any]) ?? [:]
            if let t = o["token"] as? String, (200..<300).contains(code) { return ["ok": true, "token": t] }
            return ["ok": false, "code": code == 401 ? "bad_key" : "failed", "message": code == 401 ? "ElevenLabs didn't accept the API key." : "ElevenLabs didn't give a transcription token (HTTP \(code))."]
        } catch { return ["ok": false, "message": "Couldn't reach ElevenLabs: \(error.localizedDescription)"] }
    }

    /// Whole-meeting transcription with speakers (ElevenLabs batch speech-to-text, diarized, word timestamps).
    /// `language`: an ISO code ("bg", "en"…) to pin the language, or empty to let ElevenLabs detect it
    /// (it handles meetings that switch between languages).
    static func transcribe(id: String, speakers: Int?, language: String = "", refs: [String] = [], keyterms: [String] = [], names: Bool = true) async -> [String: Any] {
        guard let k = key() else { return noKey }
        let url = file(id)
        guard FileManager.default.fileExists(atPath: url.path) else { return ["ok": false, "message": "The recording isn't on this Mac."] }
        let seconds = repairHeader(url)
        guard seconds >= 1 else { return ["ok": false, "message": "The recording is empty, so there's nothing to transcribe."] }
        // The voice samples go first, each followed by a pause, then the meeting. `refs` says where each one is,
        // so the app can see which speaker ElevenLabs put it with, and shift the meeting's times back.
        var prefix = Data(), spans: [[String: Any]] = []
        let pause = Data(count: Int(rate * 1.2) * 2)
        for v in refs.prefix(10) {
            guard let d = try? Data(contentsOf: voiceFile(v)), d.count > 44 + Int(rate) * 2 else { continue }
            let pcm = d.subdata(in: 44..<min(d.count, 44 + Int(sampleMax * rate) * 2))
            let start = Double(prefix.count / 2) / rate
            prefix.append(pcm)
            spans.append(["id": v, "start": start, "end": Double(prefix.count / 2) / rate])
            prefix.append(pause)
        }
        if !prefix.isEmpty { prefix.append(Data(count: Int(rate * 2.0) * 2)) }
        let lead = Double(prefix.count / 2) / rate
        let meetingBytes = Int(seconds * rate) * 2

        func attempt(model: String, extras: Bool) async -> (Int, [String: Any]?, String?) {
            let boundary = "barry-\(UUID().uuidString)"
            let body = FileManager.default.temporaryDirectory.appendingPathComponent("\(safe(id))-upload.bin")
            FileManager.default.createFile(atPath: body.path, contents: nil)
            guard let out = try? FileHandle(forWritingTo: body) else { return (0, nil, "Couldn't prepare the upload.") }
            defer { try? FileManager.default.removeItem(at: body) }
            func field(_ n: String, _ v: String) { out.write("--\(boundary)\r\nContent-Disposition: form-data; name=\"\(n)\"\r\n\r\n\(v)\r\n".data(using: .utf8)!) }
            field("model_id", model); field("diarize", "true"); field("timestamps_granularity", "word"); field("tag_audio_events", "false")
            if let n = speakers, n > 0 { field("num_speakers", String(min(32, n + spans.count))) }
            if extras {
                if names { field("infer_speaker_names", "true") }
                for t in keyterms.prefix(100) where !t.isEmpty && t.count <= 50 { field("keyterms", t) }
            }
            let lang = language.lowercased().filter { $0.isLetter }
            if !lang.isEmpty, lang.count <= 3 { field("language_code", lang) }
            out.write("--\(boundary)\r\nContent-Disposition: form-data; name=\"file\"; filename=\"meeting.wav\"\r\nContent-Type: audio/wav\r\n\r\n".data(using: .utf8)!)
            out.write(wavHeader(dataBytes: prefix.count + meetingBytes))
            out.write(prefix)
            if let inH = try? FileHandle(forReadingFrom: url) {
                inH.seek(toFileOffset: 44)
                var left = meetingBytes
                while left > 0 { let chunk = inH.readData(ofLength: min(4 << 20, left)); if chunk.isEmpty { break }; out.write(chunk); left -= chunk.count }
                try? inH.close()
            }
            out.write("\r\n--\(boundary)--\r\n".data(using: .utf8)!)
            try? out.close()
            var r = URLRequest(url: URL(string: "\(api)/speech-to-text")!)
            r.httpMethod = "POST"; r.timeoutInterval = 1800
            r.setValue(k, forHTTPHeaderField: "xi-api-key")
            r.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
            do {
                let progress = UploadProgress { f in MeetingRecorder.shared.onEvent?(["type": "upload", "id": id, "progress": f]) }
                let (d, resp) = try await URLSession.shared.upload(for: r, fromFile: body, delegate: progress)
                let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
                let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any]
                if o == nil { return (code, nil, "ElevenLabs sent an answer Barry couldn't read (HTTP \(code)).") }
                return (code, o, nil)
            } catch { return (-1, nil, "Couldn't reach ElevenLabs: \(error.localizedDescription)") }
        }

        var model = "scribe_v3"
        var (code, o, err) = await attempt(model: model, extras: true)
        if code >= 400, code != 401, code != 402, code != 429 {
            // The newer model or an option isn't available on this account: the plain request still works.
            model = "scribe_v2"; (code, o, err) = await attempt(model: model, extras: false)
        }
        if let err { return ["ok": false, "message": err] }
        guard let o else { return ["ok": false, "message": "ElevenLabs didn't answer."] }
        if (200..<300).contains(code) {
            var res: [String: Any] = ["ok": true, "result": o, "seconds": seconds, "lead": lead, "refs": spans, "model": model]
            if let w = try? Data(contentsOf: whoFile(id)), let t = String(data: w, encoding: .ascii) { res["who"] = t }
            return res
        }
        let detail = ((o["detail"] as? [String: Any])?["message"] as? String) ?? (o["detail"] as? String) ?? ""
        return ["ok": false, "code": code == 401 ? "bad_key" : "failed", "message": "ElevenLabs couldn't transcribe the meeting (HTTP \(code))\(detail.isEmpty ? "" : ": " + String(detail.prefix(160)))."]
    }
}
