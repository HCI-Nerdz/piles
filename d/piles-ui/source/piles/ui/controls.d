module piles.ui.controls;

import avalonia;
import piles.core;
import std.format : format;

/** Build a card-like stack for a message preview. */
Stack messagePreviewStack(MessagePreview message) {
    auto card = new Stack();
    card.margin(8, 8, 8, 8);
    card.width(180);
    card.height(120);
    card.add(new Text(message.sender.name));
    card.add(new Text(sentimentLabel(message.sentiment)));
    card.add(new Text(message.subject));
    card.add(new Text(message.previewText));
    return card;
}

Stack pileCoverStack(Pile pile, size_t count) {
    auto card = new Stack();
    card.margin(8, 8, 8, 8);
    card.width(140);
    card.height(100);
    card.add(new Text(pile.label));
    card.add(new Text(format("%d messages", count)));
    return card;
}
