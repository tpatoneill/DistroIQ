/**
 * AI Service — Claude API integration
 *
 * Uses the Anthropic Claude API to generate insights, forecasts,
 * and answer natural language questions about order and sales data.
 */

const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * Low-level helper: send a system + user message to Claude and return the text.
 */
async function askClaude(system, user, maxTokens = 800) {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
  });
  return response.content[0].text;
}

/**
 * Generate a business insight from recent order data.
 * @param {Object} data - Summary data (revenue, orders, etc.)
 * @param {Object} topRegion - Top region object { region, revenue, pct }
 * @param {string} period - Period label e.g. "30d"
 * @returns {Promise<string>} Insight text
 */
async function generateInsight(data, topRegion, period) {
  const insight = await askClaude(
    `You are a senior sales analyst for a distribution company.
Analyze the provided sales data and give 2-3 specific, actionable insights.
Focus on anomalies, trends, and opportunities. Be direct and specific.
Mention regions, accounts, or time periods by name when relevant.
Maximum 3 sentences. No bullet points — write as flowing prose.`,

    `Sales data for the past ${period}:
Revenue: $${data.revenue.toLocaleString()} (${data.vs_prior.revenue_pct > 0 ? '+' : ''}${data.vs_prior.revenue_pct}% vs prior)
Orders: ${data.orders} (${data.vs_prior.orders_pct > 0 ? '+' : ''}${data.vs_prior.orders_pct}% vs prior)
Avg order value: $${data.avg_order_value} (${data.vs_prior.aov_pct > 0 ? '+' : ''}${data.vs_prior.aov_pct}% vs prior)
Fill rate: ${data.fill_rate}%
Top region: ${topRegion.region} ($${topRegion.revenue.toLocaleString()}, ${topRegion.pct}%)

Generate a concise insight for the sales team.`
  );
  return insight;
}

/**
 * Generate a revenue forecast.
 * @param {Array} weeklyData - Array of { label, revenue }
 * @param {number} weeks - Number of weeks to forecast
 * @returns {Promise<Array>} Forecast array [{ week, predicted_revenue, confidence }]
 */
async function generateForecast(weeklyData, weeks = 4) {
  const raw = await askClaude(
    `You are a forecasting analyst. Based on the weekly revenue trend provided,
forecast the next N weeks of revenue. Account for seasonality if visible.
Return ONLY a JSON array: [{ "week": "YYYY-MM-DD", "predicted_revenue": number, "confidence": "high"|"medium"|"low" }]
No explanation, no markdown — just the JSON array.`,

    `Historical weekly revenue (most recent last):
${weeklyData.map(w => `${w.label}: $${w.revenue.toLocaleString()}`).join('\n')}

Forecast the next ${weeks} weeks.`,
    1024
  );

  // Strip any markdown fencing if present
  const cleaned = raw.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  return JSON.parse(cleaned);
}

/**
 * Answer a free-form question about the data.
 * @param {string} question - User's question
 * @param {Object} summary - Summary data
 * @param {string} topRegion - Top region name
 * @returns {Promise<string>} Answer text
 */
async function askQuestion(question, summary, topRegion) {
  const answer = await askClaude(
    `You are a data analyst assistant for a distribution company.
You have access to sales and order data described below.
Answer questions concisely and specifically. If asked for numbers,
provide them. If a question requires data you don't have, say so clearly.
Never make up data.`,

    `Current data context:
Period: last 30 days
Revenue: $${summary.revenue.toLocaleString()}
Orders: ${summary.orders}
Avg order value: $${summary.avg_order_value}
Fill rate: ${summary.fill_rate}%
Top region: ${topRegion}

User question: ${question}`
  );
  return answer;
}

module.exports = { askClaude, generateInsight, generateForecast, askQuestion };
