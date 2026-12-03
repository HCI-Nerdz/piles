module piles.core.controller;

import piles.core;
import std.datetime.systime;

struct TrayTab {
    string id;
    string messageId;
    string kind;
    string label;
}

struct PilesState {
    CanvasDoc doc;
    PilesConfig config;
    string layoutMode;
    TrayTab[] tray;
    string selectedMessageId;
    string expandedPileId;
}

PilesState createInitialState(CanvasDoc doc, PilesConfig config) {
    return PilesState(doc, config, "canvas", null, null, null);
}

CanvasDoc sortIntoPile(CanvasDoc doc, string messageId, string now) {
    foreach (ref m; doc.messages) {
        if (m.id == messageId) {
            m.lifecycle = Lifecycle.sorted;
            m.pileId = m.pileId.length ? m.pileId : pileIdForDomain(m.sender.domain);
            m.sortedAt = now;
        }
    }
    return doc;
}

PilesState tickLifecycle(PilesState state, SysTime now) {
    foreach (ref m; state.doc.messages) {
        if (m.lifecycle != Lifecycle.landing) continue;
        state.doc = sortIntoPile(state.doc, m.id, now.toISOString());
    }
    return state;
}

bool matchesGlob(string text, string pattern) {
    import std.regex : regex, matchFirst;
    import std.array : replace;
    string escaped = pattern;
    foreach (c; ['.', '+', '^', '$', '{', '}', '(', ')', '|', '[', ']', '\\']) {
        escaped = escaped.replace(c, "\\" ~ c);
    }
    escaped = escaped.replace("*", ".*");
    escaped = escaped.replace("?", ".");
    auto re = regex("^" ~ escaped ~ "$", "i");
    return !matchFirst(text, re).empty;
}
