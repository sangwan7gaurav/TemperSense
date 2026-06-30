/**
 * TamperSense — AI Explanation Engine
 * 
 * Uses Ollama locally to provide an understandable forensic report
 * based on the structured features and risk score.
 */

export async function getExplanation(riskScore, activeFeatures) {
  try {
    const featuresList = activeFeatures.map(f => `- ${f.feature.replace(/_/g, ' ')}`).join('\n');
    
    const prompt = `You are a forensic document analyst.

Fraud score: ${riskScore}

Features:
${featuresList}

Explain the risk. Be concise, professional, and explain what these indicators suggest about the document's authenticity. Limit the response to 3 sentences.`;

    const response = await fetch('http://127.0.0.1:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'qwen2.5:3b', // Or phi3, based on user suggestion
        prompt: prompt,
        stream: false
      })
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = await response.json();
    return data.response.trim();
  } catch (error) {
    console.error('⚠️ Local AI Explanation failed:', error.message);
    // Return a fallback explanation if Ollama is not running or fails
    if (riskScore >= 70) {
      return "The document contains multiple independent fraud indicators, suggesting heavy manipulation or complete forgery.";
    } else if (riskScore >= 30) {
      return "The document contains suspicious indicators that require manual review.";
    } else {
      return "No significant indicators of tampering were detected.";
    }
  }
}
