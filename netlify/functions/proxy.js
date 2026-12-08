import { channels } from '../../src/channels.jsx';

const epgUrl = 'https://www.open-epg.com/files/lithuania.xml';
const channelIds = new Set(channels.map(channel => channel.id));

function filterGuide(xml) {
  const programs = [];
  for (const [program, attributes] of xml.matchAll(/<programme\b([^>]*)>[\s\S]*?<\/programme\s*>/g)) {
    const channelId = attributes.match(/\s+channel\s*=\s*(["'])(.*?)\1/)?.[2];
    if (channelIds.has(channelId)) programs.push(program);
  }
  if (!programs.length) throw new Error('EPG response contains no supported programmes');
  return `<?xml version="1.0" encoding="UTF-8"?><tv>\n${programs.join('\n')}\n</tv>`;
}

export async function handler(event) {
  const targetUrl = event.queryStringParameters?.url;

  if (!targetUrl) {
    return {
      statusCode: 400,
      body: 'Missing url',
    };
  }

  try {
    const response = await fetch(targetUrl);
    const text = await response.text();
    const isGuide = response.ok && targetUrl === epgUrl;
    const body = isGuide ? filterGuide(text) : text;

    return {
      statusCode: response.status,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': isGuide ? 'application/xml; charset=utf-8' : response.headers.get('content-type') || 'text/plain',
      },
      body,
    };
  } catch (error) {
    console.error('Proxy error:', error);
    return {
      statusCode: 502,
      body: 'Proxy request failed',
    };
  }
}
