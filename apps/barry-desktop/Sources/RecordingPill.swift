import Cocoa
import SwiftUI

// MARK: - Recording island: meeting controls that live around the notch
//
// While a meeting records and Barry isn't in front (another app is active, or Barry's window is
// minimised or closed), a black island grows out of the notch: the level on the left of the notch,
// the timer on the right. Pointing at it opens it downwards into Pause, Stop and Open Barry, and it
// tucks back into the notch when the pointer leaves. A "Record this meeting?" offer opens the same
// way. On a screen without a notch it hangs from the middle of the menu bar. It sits at the top so
// it never covers the call's own controls at the bottom, and it never takes focus from your app.
// (Our own implementation, in the style of Dynamic Island apps for the Mac.)

final class PillModel: ObservableObject {
    @Published var seconds: Double = 0
    @Published var paused = false
    @Published var level: Double = 0 { didSet { history.append(level); if history.count > 12 { history.removeFirst(history.count - 12) } } }
    /// The last levels, newest last, for the voice wave.
    @Published var history: [Double] = []
    @Published var expanded = false
    /// The person folded the island into the notch for this recording; a click opens it again.
    @Published var minimized = false
    func minimize() { minimized = true; expanded = false }
    func restore() { minimized = false; expanded = true }
    /// False while the island is tucked into the notch (before showing and while hiding).
    @Published var visible = false
    /// Width of the hardware notch; 0 on a screen without one.
    @Published var notchWidth: CGFloat = 0
    @Published var notchHeight: CGFloat = 32
    var onPause: () -> Void = {}
    var onStop: () -> Void = {}
    var onOpen: () -> Void = {}
    /// "Record this meeting?" — shown when a calendar meeting starts or a call is detected.
    @Published var offer: PillOffer? = nil
    var onAccept: () -> Void = {}
    var onDismiss: () -> Void = {}

    var isOpen: Bool { visible && (expanded || offer != nil) }

    /// The island's size in points for the current state. The view and the pointer test share it.
    var islandSize: CGSize {
        if !visible { return CGSize(width: max(notchWidth, 60), height: notchWidth > 0 ? notchHeight : 0) }
        if offer != nil { return CGSize(width: max(notchWidth + 150, 440), height: notchHeight + 72) }
        if expanded { return CGSize(width: max(notchWidth + 140, 410), height: notchHeight + 78) }
        let wing: CGFloat = notchWidth > 0 ? 76 : 88
        return CGSize(width: notchWidth + wing * 2, height: notchHeight)
    }
}

struct PillOffer: Equatable { let title: String; let subtitle: String }

private let barryRed = Color(red: 0.91, green: 0.255, blue: 0.184)

private func clockText(_ s: Double) -> String {
    let t = Int(s), h = t / 3600, m = (t % 3600) / 60, sec = t % 60
    return h > 0 ? String(format: "%d:%02d:%02d", h, m, sec) : String(format: "%d:%02d", m, sec)
}

/// A voice wave: the middle bar is the newest microphone level and each bar further out is an older
/// one, so the wave ripples outwards in time with the voice and lies flat in silence.
private struct LevelBars: View {
    let history: [Double], paused: Bool, height: CGFloat
    var count = 5
    var barWidth: CGFloat = 2.5
    var body: some View {
        HStack(alignment: .center, spacing: barWidth * 0.9) {
            ForEach(0..<count, id: \.self) { i in
                let c = count / 2, k = abs(i - c), idx = history.count - 1 - k
                let raw = idx >= 0 ? history[idx] : 0
                let taper = 1 - 0.3 * Double(k) / Double(max(c, 1))
                let v = paused ? 0.16 : max(0.16, min(1, raw * taper * 1.15 + 0.06))
                Capsule().fill(paused ? Color.white.opacity(0.4) : barryRed.opacity(0.55 + 0.45 * v))
                    .frame(width: barWidth, height: height * v)
            }
        }
        .frame(height: height)
        .animation(.easeOut(duration: 0.1), value: history)
    }
}

private struct RecDot: View {
    let paused: Bool
    @State private var pulse = false
    var body: some View {
        Circle().fill(paused ? Color.white.opacity(0.5) : barryRed)
            .frame(width: 7, height: 7)
            .opacity(paused ? 1 : (pulse ? 0.35 : 1))
            .onAppear { withAnimation(.easeInOut(duration: 0.9).repeatForever(autoreverses: true)) { pulse = true } }
    }
}

private struct IslandButton: View {
    let symbol: String, help: String, tint: Color, fill: Color, action: () -> Void
    @State private var hover = false
    var body: some View {
        Button(action: action) {
            Image(systemName: symbol)
                .font(.system(size: 14, weight: .semibold))
                .foregroundColor(tint)
                .frame(width: 36, height: 36)
                .background(Circle().fill(fill.opacity(hover ? 1 : 0.8)))
                .scaleEffect(hover ? 1.06 : 1)
        }
        .buttonStyle(.plain)
        .help(help)
        .onHover { h in withAnimation(.easeOut(duration: 0.12)) { hover = h } }
    }
}

/// Flat top that meets the top of the screen, outward curves at the two top corners so it reads as
/// part of the notch, and rounded bottom corners.
private struct IslandShape: Shape {
    var top: CGFloat, bottom: CGFloat
    var animatableData: AnimatablePair<CGFloat, CGFloat> {
        get { AnimatablePair(top, bottom) }
        set { top = newValue.first; bottom = newValue.second }
    }
    func path(in r: CGRect) -> Path {
        var p = Path()
        let b = max(0, min(bottom, r.height - top, (r.width - 2 * top) / 2))
        p.move(to: CGPoint(x: r.minX, y: r.minY))
        p.addQuadCurve(to: CGPoint(x: r.minX + top, y: r.minY + top), control: CGPoint(x: r.minX + top, y: r.minY))
        p.addLine(to: CGPoint(x: r.minX + top, y: r.maxY - b))
        p.addQuadCurve(to: CGPoint(x: r.minX + top + b, y: r.maxY), control: CGPoint(x: r.minX + top, y: r.maxY))
        p.addLine(to: CGPoint(x: r.maxX - top - b, y: r.maxY))
        p.addQuadCurve(to: CGPoint(x: r.maxX - top, y: r.maxY - b), control: CGPoint(x: r.maxX - top, y: r.maxY))
        p.addLine(to: CGPoint(x: r.maxX - top, y: r.minY + top))
        p.addQuadCurve(to: CGPoint(x: r.maxX, y: r.minY), control: CGPoint(x: r.maxX - top, y: r.minY))
        p.closeSubpath()
        return p
    }
}

private let bodyTransition = AnyTransition.asymmetric(
    insertion: AnyTransition.opacity.combined(with: .scale(scale: 0.88, anchor: .top)).combined(with: .offset(y: -8))
        .animation(.spring(response: 0.42, dampingFraction: 0.8).delay(0.07)),
    removal: AnyTransition.opacity.animation(.easeIn(duration: 0.1)))

/// The two wings either side of the notch.
private struct TopRow: View {
    @ObservedObject var m: PillModel
    var body: some View {
        HStack(spacing: 0) {
            if m.offer != nil {
                Image(systemName: "mic.fill").font(.system(size: 11, weight: .bold)).foregroundColor(barryRed)
                Spacer(minLength: max(m.notchWidth, 16))
                Text("Record?").font(.system(size: 12, weight: .semibold)).foregroundColor(.white.opacity(0.8))
            } else {
                HStack(spacing: 7) { RecDot(paused: m.paused); LevelBars(history: m.history, paused: m.paused, height: 12) }
                Spacer(minLength: max(m.notchWidth, 16))
                HStack(spacing: 4) {
                    if m.paused { Image(systemName: "pause.fill").font(.system(size: 9, weight: .bold)) }
                    Text(clockText(m.seconds)).font(.system(size: 12.5, weight: .semibold).monospacedDigit())
                }
                .foregroundColor(m.paused ? .white.opacity(0.6) : .white)
            }
        }
        .frame(height: m.notchHeight)
    }
}

/// Opened while recording: the time, a wider level, and the controls.
private struct RecordingBody: View {
    @ObservedObject var m: PillModel
    var body: some View {
        HStack(spacing: 14) {
            VStack(alignment: .leading, spacing: 1) {
                Text(m.paused ? "Paused" : "Recording meeting")
                    .font(.system(size: 11, weight: .medium)).foregroundColor(.white.opacity(0.55))
                Text(clockText(m.seconds))
                    .font(.system(size: 24, weight: .semibold, design: .rounded).monospacedDigit())
                    .foregroundColor(.white)
            }
            Spacer(minLength: 0)
            LevelBars(history: m.history, paused: m.paused, height: 24, count: 9, barWidth: 3)
            Spacer(minLength: 0)
            HStack(spacing: 8) {
                IslandButton(symbol: m.paused ? "play.fill" : "pause.fill", help: m.paused ? "Resume recording" : "Pause recording",
                             tint: .white, fill: Color.white.opacity(0.14)) { m.onPause() }
                IslandButton(symbol: "stop.fill", help: "Stop recording", tint: .white, fill: barryRed) { m.onStop() }
                IslandButton(symbol: "arrow.up.forward.app", help: "Open Barry", tint: .white, fill: Color.white.opacity(0.14)) { m.onOpen() }
                IslandButton(symbol: "chevron.up", help: "Minimise to the notch", tint: .white.opacity(0.8), fill: Color.white.opacity(0.08)) { m.minimize() }
            }
        }
        .frame(height: 62)
    }
}

/// Opened with an offer: what's starting, Record, and Not now. Never records on its own.
private struct OfferBody: View {
    @ObservedObject var m: PillModel
    var body: some View {
        let o = m.offer ?? PillOffer(title: "", subtitle: "")
        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 2) {
                Text(o.title).font(.system(size: 13.5, weight: .semibold)).foregroundColor(.white).lineLimit(1)
                Text(o.subtitle).font(.system(size: 11.5)).foregroundColor(.white.opacity(0.6)).lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Button(action: { m.onAccept() }) {
                HStack(spacing: 6) { Circle().fill(barryRed).frame(width: 7, height: 7); Text("Record").font(.system(size: 12.5, weight: .semibold)) }
                    .foregroundColor(.black).padding(.horizontal, 14).frame(height: 30).background(Capsule().fill(Color.white))
            }
            .buttonStyle(.plain).help("Record and transcribe this meeting")
            Button(action: { m.onDismiss() }) {
                Image(systemName: "xmark").font(.system(size: 10.5, weight: .bold)).foregroundColor(.white.opacity(0.75))
                    .frame(width: 30, height: 30).background(Circle().fill(Color.white.opacity(0.12)))
            }
            .buttonStyle(.plain).help("Not now")
        }
        .frame(height: 56)
    }
}

private struct Island: View {
    @ObservedObject var m: PillModel
    var body: some View {
        let size = m.islandSize, open = m.isOpen
        let top: CGFloat = open ? 12 : 7, bottom: CGFloat = open ? 26 : 12
        let shape = IslandShape(top: top, bottom: bottom)
        VStack(spacing: 0) {
            TopRow(m: m)
            if m.visible && m.offer != nil { OfferBody(m: m).transition(bodyTransition) }
            else if m.visible && m.expanded { RecordingBody(m: m).transition(bodyTransition) }
        }
        .padding(.horizontal, top + (open ? 18 : 11))
        .opacity(m.visible ? 1 : 0)
        .frame(width: size.width, height: size.height, alignment: .top)
        .background(shape.fill(Color.black))
        .clipShape(shape)
        .shadow(color: .black.opacity(open ? 0.45 : 0), radius: open ? 18 : 0, y: open ? 8 : 0)
        .contentShape(shape)
        .onTapGesture { if m.visible && !m.expanded && m.offer == nil { m.restore() } }
        .help(m.expanded || m.offer != nil ? "" : "Click to open")
    }
}

private struct IslandRoot: View {
    @ObservedObject var m: PillModel
    var body: some View {
        Island(m: m)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
            .animation(.spring(response: 0.46, dampingFraction: 0.76), value: m.expanded)
            .animation(.spring(response: 0.48, dampingFraction: 0.76), value: m.offer)
            .animation(.spring(response: 0.5, dampingFraction: 0.78), value: m.visible)
            .animation(.easeInOut(duration: 0.2), value: m.paused)
            .contextMenu {
                if m.offer == nil {
                    Button(m.paused ? "Resume recording" : "Pause recording") { m.onPause() }
                    Button("Stop recording") { m.onStop() }
                    Divider()
                }
                Button("Open Barry") { m.onOpen() }
            }
    }
}

/// Hosting view that takes the first click even though the panel never becomes key.
private final class IslandHostingView: NSHostingView<IslandRoot> {
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
}

private final class IslandPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

final class RecordingPill {
    static let shared = RecordingPill()
    let model = PillModel()
    private var panel: IslandPanel?
    private var collapse: DispatchWorkItem?
    private var hiding: DispatchWorkItem?
    private var monitors: [Any] = []

    var isShown: Bool { (panel?.isVisible ?? false) && hiding == nil }

    private init() {}

    /// Notch width, height and centre for a screen that has one.
    private static func notchInfo(_ s: NSScreen) -> (width: CGFloat, height: CGFloat, midX: CGFloat)? {
        guard s.safeAreaInsets.top > 0, let l = s.auxiliaryTopLeftArea, let r = s.auxiliaryTopRightArea else { return nil }
        let w = s.frame.width - l.width - r.width
        return (w, s.safeAreaInsets.top, s.frame.minX + l.width + w / 2)
    }
    /// The display with a notch if there is one; otherwise the screen in use.
    private func targetScreen() -> NSScreen? {
        NSScreen.screens.first(where: { Self.notchInfo($0) != nil }) ?? NSScreen.main ?? NSScreen.screens.first
    }

    func show() {
        hiding?.cancel(); hiding = nil
        if panel == nil {
            let p = IslandPanel(contentRect: NSRect(x: 0, y: 0, width: 580, height: 160),
                                styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
            p.isOpaque = false; p.backgroundColor = .clear; p.hasShadow = false
            p.isFloatingPanel = true; p.hidesOnDeactivate = false; p.becomesKeyOnlyIfNeeded = true
            p.isReleasedWhenClosed = false; p.animationBehavior = .none
            p.acceptsMouseMovedEvents = true
            p.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
            p.isMovable = false
            p.level = .statusBar + 1      // above the menu bar, so it hugs the notch
            p.ignoresMouseEvents = true   // clicks pass through until the pointer is on the island
            p.contentView = IslandHostingView(rootView: IslandRoot(m: model))
            panel = p
        }
        layout()
        startPointer()
        if model.seconds < 3 { model.minimized = false }      // a new recording starts open
        if model.expanded == model.minimized { model.expanded = !model.minimized }
        guard let p = panel else { return }
        if !p.isVisible {
            p.alphaValue = 1
            p.orderFrontRegardless()
            DispatchQueue.main.async { [weak self] in self?.model.visible = true }
        } else if !model.visible {
            model.visible = true
        }
    }

    func hide() {
        guard let p = panel, p.isVisible, hiding == nil else { return }
        collapse?.cancel()
        model.expanded = false
        model.visible = false          // tucks back into the notch
        p.ignoresMouseEvents = true
        stopPointer()
        let w = DispatchWorkItem { [weak self] in
            guard let self, self.hiding != nil else { return }
            self.hiding = nil
            p.orderOut(nil)
        }
        hiding = w
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5, execute: w)
    }

    // The panel is wider than the island so it has room to open; the parts outside the island must
    // not swallow clicks on the menu bar. Watch the pointer and only take mouse events on the island.
    private func startPointer() {
        guard monitors.isEmpty else { return }
        let moved: () -> Void = { [weak self] in self?.pointerMoved() }
        if let g = NSEvent.addGlobalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged], handler: { _ in moved() }) { monitors.append(g) }
        if let l = NSEvent.addLocalMonitorForEvents(matching: [.mouseMoved, .leftMouseDragged], handler: { e in moved(); return e }) { monitors.append(l) }
    }
    private func stopPointer() { monitors.forEach { NSEvent.removeMonitor($0) }; monitors = [] }

    private func islandRect() -> NSRect? {
        guard let p = panel else { return nil }
        let f = p.frame, s = model.islandSize
        return NSRect(x: f.midX - s.width / 2, y: f.maxY - s.height, width: s.width, height: s.height)
    }

    private func pointerMoved() {
        guard let p = panel, p.isVisible, model.visible, var r = islandRect() else { return }
        if model.isOpen { r = r.insetBy(dx: -10, dy: -10) }   // a little slack before it closes
        let inside = r.contains(NSEvent.mouseLocation)
        if p.ignoresMouseEvents == inside { p.ignoresMouseEvents = !inside }
    }

    func layout() {
        guard let p = panel, let s = targetScreen() else { return }
        var midX = s.frame.midX
        if let n = Self.notchInfo(s) {
            model.notchWidth = n.width; model.notchHeight = n.height; midX = n.midX
        } else {
            let bar = s.frame.maxY - s.visibleFrame.maxY
            model.notchWidth = 0; model.notchHeight = bar > 10 ? bar : 28
        }
        let w: CGFloat = 580, h = model.notchHeight + 130
        p.setFrame(NSRect(x: midX - w / 2, y: s.frame.maxY - h, width: w, height: h), display: true)
    }
}
