
const prompts = {
  amazon: (productName, features) => `Write an Amazon India product description.

Product Name: ${productName}
Key Features: ${features}

Format:
1. One powerful opening sentence with the main benefit
2. Short paragraph highlighting why customers love it and only include features that are mentioned in the key features
3. 5 bullet points starting with emoji and bold feature name
4. One closing sentence

Rules:
- Include searchable keywords naturally
- Focus on value for Indian customers
- Keep under 200 words`,

  flipkart: (productName, features) => `Write a Flipkart product description.

Product Name: ${productName}
Key Features: ${features}

Format:
1. Catchy opening line about best deal or value
2. Short paragraph about key benefits and only include features that are mentioned in the key features
3. 4-5 bullet points with emojis
4. Closing line about value

Rules:
- Highlight value for money
- Energetic deal-focused language
- Keep under 150 words`,

  meesho: (productName, features) => `Write a Meesho product description.

Product Name: ${productName}
Key Features: ${features}

Format:
1. Very catchy first line like a WhatsApp forward
2. 3-4 short punchy sentences about benefits
3. 4 bullet points with emojis
4. Call to action for resellers

Rules:
- Very casual and conversational tone
- Like telling a friend about a great product
- Perfect for sharing on WhatsApp
- Keep under 120 words`,

  general: (productName, features) => `Write a general product description.

Product Name: ${productName}
Key Features: ${features}

Format:
1. One strong opening sentence
2. Two sentences about main benefits and only include features that are mentioned in the key features
3. 4-5 bullet points with emojis
4. One closing sentence

Rules:
- Professional but friendly tone
- Works for any platform or website
- Keep under 150 words`
}

export async function generateProductDescription(productName, features, platform, onChunk) {

  const selectedPrompt = prompts[platform](productName, features)

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      stream: true,
      system: 'You are an expert ecommerce copywriter for Indian markets. You write high-converting product descriptions tailored to each platform. Always highlight benefits over features. Never use generic filler phrases.',
      messages: [
        {
          role: "user",
          content: selectedPrompt
        }
      ]
    })
  })

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const chunk = decoder.decode(value)
    const lines = chunk.split('\n')

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6)
      if (data === '[DONE]') continue

      try {
        const parsed = JSON.parse(data)
        if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
          onChunk(parsed.delta.text)
        }
      } catch (e) {
        continue
      }
    }
  }
}