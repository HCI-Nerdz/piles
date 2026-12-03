module piles.core.sentiment;

import piles.core;

struct SentimentResult {
    Sentiment sentiment;
    Urgency urgency;
    bool important;
    string reason;
}

SentimentResult scoreHeuristic(string subject, string preview, string body, string domain) {
    import std.algorithm : canFind;
    import std.uni : toLower;
    string text = (subject ~ " " ~ preview ~ " " ~ body).toLower();

    if (text.canFind("ssn") || text.canFind("routing number") || text.canFind("bank details")) {
        return SentimentResult(Sentiment.bad, Urgency.none, true, "Possible scam");
    }
    if (text.canFind("verification code") || text.canFind("sign-in code")) {
        return SentimentResult(Sentiment.neutral, Urgency.now, true, "Login code");
    }
    if (text.canFind("apy") && text.canFind("%")) {
        return SentimentResult(Sentiment.bad, Urgency.soon, true, "Rate change");
    }
    if (domain.canFind("github")) {
        return SentimentResult(Sentiment.mostly_good, Urgency.none, false, "Platform notification");
    }
    return SentimentResult(Sentiment.neutral, Urgency.none, false, "");
}
