const urlPattern =
  /\b(?:https?|ftp):\/\/[^\s<>"'`]+|\bwww\.[^\s<>"'`]+|\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#][^\s<>"'`]*)?/i;

const phonePattern = /(?:\+?250[\s.-]*)?0?7[2389][\s.-]*(?:\d[\s.-]*){7}/;
const genericDigitsPattern = /(?:\d[\s.-]*){9,}/;
const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const handlePattern = /@[\w.]{2,}/;
const socialKeywordsPattern = /\b(?:whatsapp|telegram|instagram|insta|snapchat|snap|tiktok|facebook|fb|ig)\b/i;

export function containsExternalLink(text: string): boolean {
  return urlPattern.test(text);
}

export function containsContactInfo(text: string): boolean {
  return (
    phonePattern.test(text) ||
    genericDigitsPattern.test(text) ||
    emailPattern.test(text) ||
    containsExternalLink(text) ||
    handlePattern.test(text) ||
    socialKeywordsPattern.test(text)
  );
}
