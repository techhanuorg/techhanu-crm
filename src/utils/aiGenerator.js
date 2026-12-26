export async function generateAIMessage({
  client,
  messageType,
  tone,
  channel,
  customOffer,
  apiKey,
  agencyName = 'Techhanu',
}) {
  const prompt = `You are an expert agency account manager at ${agencyName}.
Write a ${tone.toLowerCase()} ${channel} message to ${client.name} (${client.company}).
Current Service: ${client.service} ($${client.mrr}/mo)
Renewal Date: ${client.renewalDate}
Message Type: ${messageType}
Client Notes: ${client.notes || 'None'}
${customOffer ? `Offer / Extra Context: ${customOffer}` : ''}

Keep it concise, persuasive, personalized, and ready to send. ${
    channel === 'Email' ? 'Include a clear Subject line at the top.' : 'Format cleanly for WhatsApp.'
  }`;

  if (apiKey && apiKey.trim().length > 10) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { text: text.trim(), source: 'Gemini AI' };
      }
    } catch {
      // Fall back to built-in Smart AI Engine if network/key fails
    }
  }

  return {
    text: buildSmartTemplate({ client, messageType, tone, channel, customOffer, agencyName }),
    source: 'Techhanu Smart AI',
  };
}

function buildSmartTemplate({ client, messageType, tone, channel, customOffer, agencyName }) {
  const firstName = client.name.split(' ')[0];
  const isEmail = channel === 'Email';
  const offerLine = customOffer
    ? `\n\n${customOffer}`
    : '';

  const greetings = {
    Professional: `Hi ${firstName},`,
    Friendly: `Hey ${firstName}! Hope you're having a great week.`,
    Urgent: `Hi ${firstName} — quick heads-up regarding ${client.company},`,
    VIP: `Dear ${firstName},`,
  };

  const signoffs = {
    Professional: `Best regards,\nTeam ${agencyName}`,
    Friendly: `Cheers,\n${agencyName} Team`,
    Urgent: `Let's lock this in today,\nTeam ${agencyName}`,
    VIP: `Warmest regards,\nYour ${agencyName} Partner Team`,
  };

  const greeting = greetings[tone] || greetings.Professional;
  const signoff = signoffs[tone] || signoffs.Professional;

  let subject = '';
  let body = '';

  if (messageType === 'renewal') {
    subject = `Subject: ${client.company} × ${agencyName} — Upcoming Renewal (${client.renewalDate})\n\n`;
    body = `Your ${client.service} retainer ($${client.mrr}/mo) with ${agencyName} is coming up for renewal on ${client.renewalDate}. We've loved driving growth for ${client.company} and want to ensure zero interruption to your campaigns.${offerLine || '\n\nIf you renew before the due date, we can lock in your current rate and include a complimentary Q1 strategy & performance audit.'}\n\nShall I send over the renewal invoice so we're all set?`;
  } else if (messageType === 'offer') {
    subject = `Subject: Exclusive New Growth Offer for ${client.company}\n\n`;
    body = `Based on our recent work on ${client.service} for ${client.company}, we spotted a high-ROI opportunity to scale your results even faster.${offerLine || '\n\nWe are rolling out our new AI-powered growth add-on for select clients, and I’d love to give ' + client.company + ' priority access.'}\n\nWould you be open to a quick 10-minute call this week to walk through it?`;
  } else if (messageType === 'followup') {
    subject = `Subject: Quick check-in — ${client.company} & ${agencyName}\n\n`;
    body = `Just checking in on ${client.company}'s ${client.service} progress. Everything is running smoothly on our end, and we're preparing next month's optimization roadmap.${offerLine}\n\nLet me know if you have any feedback or new priorities we should factor in!`;
  } else {
    subject = `Subject: We'd love to have ${client.company} back at ${agencyName}\n\n`;
    body = `It’s been a little while since we worked together on ${client.service}. We’ve recently upgraded our stack at ${agencyName} with new AI automation and conversion tools.${offerLine || '\n\nI’d love to offer ' + client.company + ' a complimentary audit + 15% off your first month back.'}\n\nInterested in catching up for 10 minutes?`;
  }

  return `${isEmail ? subject : ''}${greeting}\n\n${body}\n\n${signoff}`;
}
