// Keep the crawler list in public/robots.txt in sync with this server rule.
const crawler =
  /GPTBot|OAI-SearchBot|ChatGPT-User|ClaudeBot|Claude-User|Claude-SearchBot|anthropic-ai|Claude-Web|CCBot|PerplexityBot|Perplexity-User|Bytespider|Amazonbot|Applebot-Extended|Google-Extended|Google-CloudVertexBot|Meta-ExternalAgent|Meta-ExternalFetcher|cohere-ai|cohere-training|MistralAI-User|AI2Bot|Ai2Bot-Dolma|Diffbot|YouBot|DuckAssistBot/i;
export function blockedAgent(agent?: string | null) {
  return crawler.test(agent ?? "");
}
