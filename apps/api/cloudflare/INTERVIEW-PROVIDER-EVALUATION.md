# Provider evaluation — 2026-12-29
Preferred candidate: Workers AI on Workers Free, conditional on privacy review and account verification. Published allocation 10,000 neurons/day; free plan rejects excess. Some models require billing; exclude them. No paid plan, prepaid credits, paid fallback or AI Gateway logging.
https://developers.cloudflare.com/workers-ai/platform/pricing/
Alternative: OpenRouter explicit free variant, 50 requests/day without credit purchase. No paid fallback or plugins. ZDR routing has exceptions and endpoint eligibility must be verified.
https://openrouter.ai/docs/guides/routing/model-variants/free
https://openrouter.ai/docs/guides/features/zdr
Release gates: confirm actual free account and model eligibility, provider retention/training terms, disable content logging, validate bounded inputs/outputs, test fictional data only, enforce explicit user consent before transmission, fail closed on quota or configuration failure. No provider selected for production, no credentials, no inference calls. Never persist manuscripts or answers in interview storage.
