const emailAddress = /(?<![\w.+%/@-])[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}(?![a-z0-9@_-])/giu;
const contactContext = /(?:\b(?:e[-‑ ]?mail|contact|enquir(?:e|ies)|inquir(?:e|ies)|questions?|reach out|reach us|get in touch|write to|send|submit|apply)\b|联系|邮箱|电邮|邮件)/iu;
const phoneField = /(?:\b(?:contact phone(?: number)?|telephone(?: number)?|phone(?: number)?|tel\.?|toll[- ]free number)(?:\s*\([^\n)]{1,40}\))?|联系电话|电话|電話)\s*[:：]?\s*(\+?\(?\d[\d ().-]{5,30}\d)(?:\s*(?:ext?\.?|extension|x|分机)\s*(\d{1,6})\b)?/giu;
const contactLine = /^(?:Contact email|Contact phone): .+$/u;
const platformSupport = /\b(?:technical support|website support|help desk|account support|newsletter)\b/iu;

export function extractOpportunityContacts(texts: readonly (string | null | undefined)[], sourceUrl: string) {
  const emails = new Map<string, string>();
  const phones = new Map<string, string>();
  const sourceHost = new URL(sourceUrl).hostname.replace(/^www\./u, "");
  for (const input of texts) {
    const text = input?.split(/\b(?:Post navigation|Search current open calls|Related opportunities|Related Articles|Subscribe to our newsletter)\b/iu)[0] ?? "";
    for (const match of text.matchAll(emailAddress)) {
      const email = match[0];
      const key = email.toLowerCase();
      const [local, host] = key.split("@");
      if (/^(?:no[-_.]?reply|do[-_.]?not[-_.]?reply|unsubscribe)(?:[+._-]|$)/u.test(local)
        || /(?:^|\.)(?:example\.(?:com|net|org)|example|invalid|test)$/u.test(host)) continue;
      const context = text.slice(Math.max(0, match.index - 110), match.index);
      const clause = context.split(/\n|[.!?]\s+(?=[A-Z])/u).at(-1) ?? "";
      const following = text.slice(match.index + email.length, match.index + email.length + 64);
      if (!/mailto:\s*$/iu.test(clause) && !contactContext.test(clause)
        && !/^\s*\.?\s+(?:for (?:questions?|inquir(?:ies|y)|more information|assistance)|with (?:any )?questions?)/iu.test(following)) continue;
      // A directory's account and technical support is not the host's contact.
      if (platformSupport.test(clause)
        && (host === sourceHost || /\b(?:platform|website|account|newsletter)\b/iu.test(clause))) continue;
      if (!emails.has(key)) emails.set(key, email);
    }
    for (const match of text.matchAll(phoneField)) {
      const number = match[1].trim();
      const extension = match[2];
      const clause = text.slice(Math.max(0, match.index - 65), match.index).split(/\n|[.!?]\s+/u).at(-1) ?? "";
      if (platformSupport.test(clause) || /^(?:\d{4}-\d{2}-\d{2}|\d{1,2}\.\d{1,2}\.\d{4})$/u.test(number)) continue;
      const digits = number.replace(/\D/gu, "");
      const key = extension ? `${digits};ext=${extension}` : digits;
      if (digits.length >= 7 && digits.length <= 15 && !phones.has(key)) {
        phones.set(key, extension ? `${number} ext. ${extension}` : number);
      }
    }
  }
  return { emails: [...emails.values()], phones: [...phones.values()] };
}

export function contactPhoneHref(value: string) {
  const [number, extension] = value.split(" ext. ");
  const dial = (number.startsWith("+") ? number.replace("(0)", "") : number).replace(/[^+\d]/gu, "");
  return `tel:${dial}${extension ? `;ext=${extension}` : ""}`;
}

export function withOpportunityContactLines(description: string | null, contacts: ReturnType<typeof extractOpportunityContacts>) {
  const lines = [...contacts.emails.map(email => `Contact email: ${email}`),
    ...contacts.phones.map(phone => `Contact phone: ${phone}`)];
  if (!lines.length) return description;
  return [description && withoutOpportunityContactLines(description), ...lines].filter(Boolean).join("\n\n");
}

export function withoutOpportunityContactLines(description: string) {
  return description.split("\n").filter(line => !contactLine.test(line)).join("\n").trim();
}
