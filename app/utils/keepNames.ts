/** Names never split across lines ("HOUSE / OF SENSES"): their spaces become non-breaking */
export const keepNames = (text: string) => text.replace(/House of Senses/gi, (m) => m.replace(/ /g, "\u00a0"));
