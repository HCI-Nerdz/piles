module piles.core;

enum Sentiment {
    good,
    mostly_good,
    neutral,
    mostly_bad,
    bad
}

enum Urgency {
    none,
    soon,
    now
}

enum Lifecycle {
    landing,
    sorted,
    archived
}

struct Sender {
    string name;
    string domain;
    string username;
    string logoUrl;
}

struct CanvasPosition {
    double x;
    double y;
    double rotation;
    int zIndex;
}

struct MessagePreview {
    string id;
    Sender sender;
    string subject;
    string previewText;
    string bodyText;
    string receivedAt;
    Sentiment sentiment;
    Urgency urgency;
    bool important;
    CanvasPosition canvas;
    Lifecycle lifecycle;
    string pileId;
    string landedAt;
    string sortedAt;
}

struct Pile {
    string id;
    string label;
    string domain;
    string logoUrl;
    string[] messageIds;
    string coverMessageId;
}

struct CanvasDoc {
    string id;
    string title;
    string parentPileId;
    MessagePreview[] messages;
    Pile[] piles;
}

struct PilesConfig {
    long landingSortAfterMs = 1_800_000;
    long greyFadeAfterMs = 36_000_000;
    long canvasRemoveAfterMs = 36_000_000;
}

string sentimentLabel(Sentiment s) {
    final switch (s) {
        case Sentiment.good: return "Good";
        case Sentiment.mostly_good: return "Mostly Good";
        case Sentiment.neutral: return "Neutral";
        case Sentiment.mostly_bad: return "Mostly Bad";
        case Sentiment.bad: return "Bad";
    }
}

string sentimentColor(Sentiment s) {
    final switch (s) {
        case Sentiment.good: return "#22c55e";
        case Sentiment.mostly_good: return "#3b82f6";
        case Sentiment.neutral: return "#94a3b8";
        case Sentiment.mostly_bad: return "#eab308";
        case Sentiment.bad: return "#ef4444";
    }
}

string pileIdForDomain(string domain) {
    import std.uni : toLower;
    import std.array : replace;
    domain = domain.toLower();
    switch (domain) {
        case "github.com", "notifications.github.com":
            return "pile-github";
        default:
            import std.array : replace;
            return "pile-" ~ domain.replace(".", "-");
    }
}
