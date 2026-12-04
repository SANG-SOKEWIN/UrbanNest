import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy notice", description: "How this fictional demonstration handles enquiries and concierge messages.", alternates: { canonical: "/privacy" } };

const sections = [
  ["This is a demonstration", "UrbanNest Cambodia is a fictional company created for a software portfolio. Please do not enter real personal details."],
  ["Demo mode", "Without a tester access code, your entries are checked on the server and then discarded. Nothing is stored or sent."],
  ["Authorised testing", "With a valid code, the name, phone number, optional email, message, preferences and consent time are stored in a Supabase database. A Telegram alert tells the project owner that a request arrived. It contains a reference, the request type, the property, any preferred viewing time, the submission time and status, and no contact details or message."],
  ["Retention", "Stored requests are deleted automatically after 30 days."],
  ["Abuse protection", "A one-way code derived from your network address is kept for up to about a day to limit repeated submissions."],
  ["UrbanNest Concierge", "The chat is not saved by UrbanNest. By default your messages are understood by our own server. AI understanding is optional, only for people aged 18 or over, and only when you agree: your message, a few earlier messages and your search preferences are then sent to Google Gemini on its free tier. Google may use that content to improve its products and human reviewers may read it. Do not type personal or confidential information. It is not offered in the European Economic Area, Switzerland or the United Kingdom. Counts of AI requests, linked to a one-way code from your network address, are kept for about a week."],
  ["Favorites", "Saved homes are kept in your own browser, not on our server."],
];

export default function PrivacyPage() {
  return (
    <div className="container-page pt-[calc(var(--spacing-header)+4rem)] pb-24">
      <h1 className="text-5xl md:text-6xl">Privacy notice</h1>
      {sections.map(([title, body]) => (
        <section key={title} className="mt-10 max-w-2xl">
          <h2 className="text-3xl">{title}</h2>
          <p className="body-copy mt-3">{body}</p>
        </section>
      ))}
    </div>
  );
}
