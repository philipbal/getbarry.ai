import Foundation
import AppKit
import EventKit
import CoreAudio

// MARK: - Calendar and call detection for Barry Meetings
//
// The calendar comes from macOS (EventKit), which already syncs the Google, Outlook/Exchange and iCloud
// accounts added in System Settings › Internet Accounts, so there is no separate sign-in. Barry reads
// upcoming events (title, time, attendees, meeting link) to list them in Meetings, to offer recording a
// minute before they start, and to suggest speaker names. Nothing from the calendar is stored or sent.
//
// Call detection: when the microphone is in use by another app while a call app (Zoom, Teams, Webex,
// FaceTime, Slack, or a browser for Meet) is running, Barry offers to record. It never starts on its own.

final class BarryCalendar {
    static let shared = BarryCalendar()
    let store = EKEventStore()

    var status: String {
        switch EKEventStore.authorizationStatus(for: .event).rawValue {
        case 0: return "notDetermined"
        case 1: return "restricted"
        case 2: return "denied"
        case 4: return "writeOnly"
        default: return "granted"   // 3: authorized / full access
        }
    }

    func requestAccess() async -> String {
        if status == "notDetermined" || status == "writeOnly" {
            if #available(macOS 14.0, *) { _ = try? await store.requestFullAccessToEvents() }
            else { _ = await withCheckedContinuation { (c: CheckedContinuation<Bool, Never>) in store.requestAccess(to: .event) { g, _ in c.resume(returning: g) } } }
        }
        return status
    }

    private static let iso: ISO8601DateFormatter = { let f = ISO8601DateFormatter(); f.formatOptions = [.withInternetDateTime]; return f }()

    /// A meeting link from the event's URL, location or notes (Zoom, Meet, Teams, Webex).
    static func link(_ e: EKEvent) -> String {
        if let u = e.url?.absoluteString, !u.isEmpty { return u }
        let text = [e.location ?? "", e.notes ?? ""].joined(separator: "\n")
        let pattern = #"https://[^\s<>"]*(zoom\.us|meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|webex\.com)[^\s<>"]*"#
        if let r = text.range(of: pattern, options: .regularExpression) { return String(text[r]) }
        return ""
    }

    /// Upcoming timed events from `from` for `hours`, skipping all-day events and ones you declined.
    func events(from: Date = Date().addingTimeInterval(-3 * 3600), hours: Double = 48) -> [EKEvent] {
        guard status == "granted" else { return [] }
        let pred = store.predicateForEvents(withStart: from, end: Date().addingTimeInterval(hours * 3600), calendars: nil)
        return store.events(matching: pred)
            .filter { !$0.isAllDay && $0.status != .canceled }
            .filter { e in !(e.attendees ?? []).contains { $0.isCurrentUser && $0.participantStatus == .declined } }
            .sorted { $0.startDate < $1.startDate }
    }

    static func json(_ e: EKEvent) -> [String: Any] {
        let people: [[String: Any]] = (e.attendees ?? []).compactMap { a in
            let email = a.url.absoluteString.hasPrefix("mailto:") ? String(a.url.absoluteString.dropFirst(7)) : ""
            let name = a.name ?? email
            if name.isEmpty || a.participantType == .room || a.participantType == .resource { return nil }
            return ["name": name, "email": email, "me": a.isCurrentUser]
        }
        return ["id": e.eventIdentifier ?? UUID().uuidString, "title": e.title ?? "Meeting", "start": iso.string(from: e.startDate), "end": iso.string(from: e.endDate),
                "location": e.location ?? "", "link": link(e), "calendar": e.calendar?.title ?? "", "attendees": people]
    }

    func upcoming() -> [String: Any] {
        ["ok": true, "status": status, "events": events().filter { $0.endDate > Date() }.prefix(40).map(Self.json)]
    }
}

final class CallWatcher {
    static let shared = CallWatcher()
    /// (kind "call" or "calendar", title, subtitle, payload for the web view)
    var onOffer: ((String, String, String, [String: Any]) -> Void)?
    var onCallEnded: (() -> Void)?

    var calendarPrompt: Bool { get { UserDefaults.standard.object(forKey: "barry.calPrompt") as? Bool ?? true } set { UserDefaults.standard.set(newValue, forKey: "barry.calPrompt") } }
    var callPrompt: Bool { get { UserDefaults.standard.object(forKey: "barry.callPrompt") as? Bool ?? true } set { UserDefaults.standard.set(newValue, forKey: "barry.callPrompt") } }

    private var timer: Timer?
    private var offeredCall = false, quietSince: Date?
    private var offeredEvents = Set<String>()

    static let callApps: [(String, String)] = [
        ("us.zoom.xos", "Zoom"), ("com.microsoft.teams2", "Teams"), ("com.microsoft.teams", "Teams"),
        ("com.cisco.webexmeetingsapp", "Webex"), ("com.webex.meetingmanager", "Webex"), ("com.apple.FaceTime", "FaceTime"),
        ("com.tinyspeck.slackmacgap", "Slack"), ("com.hnc.Discord", "Discord"),
    ]
    static let browsers: Set<String> = ["com.google.Chrome", "com.apple.Safari", "company.thebrowser.Browser", "com.microsoft.edgemac", "com.brave.Browser", "org.mozilla.firefox"]

    func start() {
        guard timer == nil else { return }
        let t = Timer(timeInterval: 3, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(t, forMode: .common); timer = t
    }

    /// Whether any app is using the default microphone right now.
    static func micInUse() -> Bool {
        var dev = AudioObjectID(0), size = UInt32(MemoryLayout<AudioObjectID>.size)
        var addr = AudioObjectPropertyAddress(mSelector: kAudioHardwarePropertyDefaultInputDevice, mScope: kAudioObjectPropertyScopeGlobal, mElement: kAudioObjectPropertyElementMain)
        guard AudioObjectGetPropertyData(AudioObjectID(kAudioObjectSystemObject), &addr, 0, nil, &size, &dev) == noErr, dev != 0 else { return false }
        var running = UInt32(0); size = UInt32(MemoryLayout<UInt32>.size)
        addr.mSelector = kAudioDevicePropertyDeviceIsRunningSomewhere
        guard AudioObjectGetPropertyData(dev, &addr, 0, nil, &size, &running) == noErr else { return false }
        return running != 0
    }

    /// The call app most likely in use: a running call app, or the browser in front (for Google Meet).
    static func callApp() -> String? {
        let running = NSWorkspace.shared.runningApplications
        let ids = Set(running.compactMap { $0.bundleIdentifier })
        if let front = NSWorkspace.shared.frontmostApplication?.bundleIdentifier, let hit = callApps.first(where: { $0.0 == front }) { return hit.1 }
        if let hit = callApps.first(where: { ids.contains($0.0) }) { return hit.1 }
        if let front = NSWorkspace.shared.frontmostApplication?.bundleIdentifier, browsers.contains(front) { return "your browser" }
        return nil
    }

    /// An event happening now (or starting within two minutes), to name what's being recorded.
    func currentEvent() -> EKEvent? {
        let now = Date()
        return BarryCalendar.shared.events(from: now.addingTimeInterval(-4 * 3600), hours: 0.05)
            .first { $0.startDate <= now.addingTimeInterval(120) && $0.endDate > now }
    }

    private func tick() {
        let recording = MeetingRecorder.shared.recording
        // 1. A calendar meeting is about to start (or just started): offer once per event.
        if calendarPrompt, !recording, BarryCalendar.shared.status == "granted" {
            let now = Date()
            for e in BarryCalendar.shared.events(from: now.addingTimeInterval(-3 * 60), hours: 0.05) {
                guard let id = e.eventIdentifier, !offeredEvents.contains(id) else { continue }
                let startsIn = e.startDate.timeIntervalSince(now)
                let hasPeople = (e.attendees ?? []).count > 1 || !BarryCalendar.link(e).isEmpty
                guard hasPeople, startsIn <= 60, startsIn > -180 else { continue }
                offeredEvents.insert(id)
                let sub = startsIn > 5 ? "Starts in a minute" : "Starting now"
                onOffer?("calendar", e.title ?? "Your meeting", sub, ["event": BarryCalendar.json(e)])
                return
            }
        }
        // 2. Another app is using the mic while a call app runs: offer once per call.
        //    (Barry's own voice calls use the mic too, so nothing is offered while Barry is in front.)
        guard callPrompt, !recording else { return }
        if Self.micInUse(), !NSApp.isActive, let app = Self.callApp() {
            quietSince = nil
            if !offeredCall {
                offeredCall = true
                let ev = currentEvent()
                onOffer?("call", ev?.title ?? "You're on a call", ev != nil ? "\(app) call" : "Record it with Barry?", ev.map { ["event": BarryCalendar.json($0), "app": app] } ?? ["app": app])
            }
        } else if offeredCall {
            if quietSince == nil { quietSince = Date() }
            if let q = quietSince, Date().timeIntervalSince(q) > 12 { offeredCall = false; quietSince = nil; onCallEnded?() }
        }
    }
}
