# AI Providers Setup Guide

HJ Chat UI now supports **multiple AI providers** with a unified interface. You can use local models with Ollama or connect to cloud AI services.

## Supported AI Providers

| Provider | Models Available | API Key Required | Cost |
|----------|-----------------|------------------|------|
| **Ollama** | TinyLlama, Gemma 2B, Llama 2, Mistral, etc. | ❌ No | Free (Local) |
| **OpenAI** | GPT-4o, GPT-4 Turbo, GPT-3.5 Turbo | ✅ Yes | Paid |
| **Claude (Anthropic)** | Claude 3.5 Sonnet, Claude 3 Opus, Haiku | ✅ Yes | Paid |
| **Google Gemini** | Gemini 1.5 Pro, Gemini 1.5 Flash | ✅ Yes | Free tier + Paid |

---

## Quick Setup

### 1. Open Settings
Click the **Settings ⚙** button in the top-right corner of the app.

### 2. Navigate to AI Providers Section
Scroll to the **🤖 AI Providers** section.

### 3. Configure Your Preferred Provider(s)

---

## Provider-Specific Setup

### Ollama (Local AI)

**No API key required** - Runs entirely on your computer!

#### Setup Steps:
1. **Install Ollama** from https://ollama.ai
2. **Pull models** you want to use:
   ```bash
   ollama pull tinyllama
   ollama pull gemma2:2b
   ollama pull llama2
   ```
3. **Start Ollama** service:
   ```bash
   ollama serve
   ```
   (Usually starts automatically at `http://localhost:11434`)
4. In HJ Chat UI settings:
   - Enter Ollama URL: `http://localhost:11434`
   - Click **Test** to verify connection
   - Click **Save Settings**

#### Benefits:
- ✅ Completely free
- ✅ No API key needed
- ✅ Works offline
- ✅ Full privacy (data stays local)
- ⚠️ Requires decent hardware (GPU recommended)

---

### OpenAI (GPT Models)

Provides access to GPT-4, GPT-3.5 and other OpenAI models.

#### Setup Steps:
1. **Get API Key**:
   - Go to https://platform.openai.com/api-keys
   - Sign in or create account
   - Click "Create new secret key"
   - Copy the key (starts with `sk-...`)

2. In HJ Chat UI settings:
   - Paste API key in **OpenAI** field
   - Click **Test** to verify
   - Click **Save Settings**

#### Available Models:
- `gpt-4o` - Latest flagship model
- `gpt-4o-mini` - Smaller, faster GPT-4
- `gpt-4-turbo` - Fast GPT-4 variant
- `gpt-3.5-turbo` - Faster, cheaper option

#### Pricing:
- GPT-4o: ~$5 per million input tokens
- GPT-3.5 Turbo: ~$0.50 per million tokens
- Check https://openai.com/pricing for latest

---

### Claude (Anthropic)

Access Claude 3.5 Sonnet, Opus, and other Claude models.

#### Setup Steps:
1. **Get API Key**:
   - Go to https://console.anthropic.com/
   - Sign up for an account
   - Navigate to API Keys section
   - Create a new API key
   - Copy the key (starts with `sk-ant-...`)

2. In HJ Chat UI settings:
   - Paste API key in **Claude (Anthropic)** field
   - Click **Test** to verify
   - Click **Save Settings**

#### Available Models:
- `claude-3-5-sonnet-20241022` - Latest Claude 3.5 (recommended)
- `claude-3-opus-20240229` - Most capable model
- `claude-3-sonnet-20240229` - Balanced performance
- `claude-3-haiku-20240307` - Fastest, most affordable

#### Pricing:
- Claude 3.5 Sonnet: ~$3 per million input tokens
- Claude 3 Haiku: ~$0.25 per million tokens
- Check https://www.anthropic.com/pricing for latest

---

### Google Gemini

Access Google's Gemini 1.5 Pro and Flash models.

#### Setup Steps:
1. **Get API Key**:
   - Go to https://makersuite.google.com/app/apikey
   - Sign in with Google account
   - Click "Create API Key"
   - Copy the key (starts with `AIza...`)

2. In HJ Chat UI settings:
   - Paste API key in **Google Gemini** field
   - Click **Test** to verify
   - Click **Save Settings**

#### Available Models:
- `gemini-1.5-pro` - Most capable
- `gemini-1.5-flash` - Fast and efficient
- `gemini-pro` - Previous generation

#### Pricing:
- **Free tier**: 15 requests per minute
- **Paid**: $7 per million input tokens (Gemini 1.5 Pro)
- Check https://ai.google.dev/pricing for latest

---

## Using Multiple Providers

You can configure **all providers** and switch between them:

1. **Configure all API keys** you want to use in Settings
2. **Select provider** from dropdown in chat header:
   - Ollama (Local)
   - OpenAI
   - Claude
   - Gemini
3. **Select model** from the model dropdown
4. Start chatting!

---

## Security & Privacy

### API Key Storage:
- ✅ API keys are stored **encrypted** in IndexedDB
- ✅ Keys are **never sent** to any server except the chosen AI provider
- ✅ Keys are **session-based** and non-extractable
- ✅ All connections use **HTTPS**

### Data Privacy:
- **Ollama**: All data stays on your local machine
- **OpenAI/Claude/Gemini**: Data is sent to their servers (see their privacy policies)

### Best Practices:
1. **Never share** your API keys
2. **Regenerate keys** if you suspect compromise
3. **Set usage limits** in provider dashboards
4. **Monitor usage** to avoid unexpected charges
5. **Use Ollama** for sensitive/private conversations

---

## Troubleshooting

### Ollama Not Connecting

**Problem**: "Cannot connect to Ollama service"

**Solutions**:
1. Check if Ollama is running:
   ```bash
   ollama list
   ```
2. Restart Ollama service:
   ```bash
   ollama serve
   ```
3. Verify URL is correct: `http://localhost:11434`
4. Check firewall isn't blocking port 11434

---

### API Key Invalid

**Problem**: "Invalid API key" or "Unauthorized"

**Solutions**:
1. Verify you copied the **complete key**
2. Check key hasn't been revoked in provider dashboard
3. Ensure billing is set up (for paid providers)
4. Try generating a **new key**

---

### Model Not Available

**Problem**: Model shows in dropdown but fails

**Solutions**:
- **Ollama**: Pull the model first:
  ```bash
  ollama pull model-name
  ```
- **Cloud providers**: Check if model is available in your region/plan

---

### Rate Limiting

**Problem**: "Too many requests" or "Rate limit exceeded"

**Solutions**:
1. **Wait** a few minutes before retrying
2. **Upgrade** to paid tier for higher limits
3. **Switch to different provider** temporarily

---

## Cost Management

### Tips to Save Money:

1. **Use Ollama for development/testing**
   - Free and unlimited
   - Great for experimentation

2. **Start with cheaper models**
   - GPT-3.5 Turbo instead of GPT-4
   - Claude Haiku instead of Opus
   - Gemini Flash instead of Pro

3. **Set usage limits**
   - OpenAI: Set monthly budget limits
   - Claude: Set usage notifications
   - Gemini: Use free tier when possible

4. **Monitor usage**
   - Check provider dashboards regularly
   - Enable usage alerts

---

## Recommended Configurations

### For Learning/Experimentation:
- **Primary**: Ollama (tinyllama or gemma2:2b)
- **Secondary**: Gemini (free tier)
- **Cost**: Free

### For General Use:
- **Primary**: Claude Haiku (fast, affordable)
- **Secondary**: GPT-3.5 Turbo
- **Fallback**: Ollama
- **Cost**: ~$10-50/month

### For Professional Work:
- **Primary**: Claude 3.5 Sonnet or GPT-4o
- **Secondary**: Gemini 1.5 Pro
- **Testing**: Ollama
- **Cost**: $50-200/month depending on usage

---

## Getting API Keys (Quick Links)

| Provider | Get API Key | Documentation |
|----------|-------------|---------------|
| OpenAI | https://platform.openai.com/api-keys | https://platform.openai.com/docs |
| Anthropic | https://console.anthropic.com/ | https://docs.anthropic.com |
| Google Gemini | https://makersuite.google.com/app/apikey | https://ai.google.dev |
| Ollama | N/A (Local) | https://ollama.ai/docs |

---

## FAQ

### Q: Can I use multiple providers at once?
**A**: Yes! Configure all providers and switch between them using the dropdown.

### Q: Which provider is best?
**A**: Depends on your needs:
- **Best quality**: Claude 3.5 Sonnet or GPT-4o
- **Best value**: Claude Haiku or GPT-3.5
- **Best privacy**: Ollama (local)
- **Best free option**: Gemini free tier or Ollama

### Q: Are my API keys safe?
**A**: Yes, they're encrypted and stored locally. Never shared except with your chosen provider.

### Q: Can I use Ollama without internet?
**A**: Yes! Ollama runs completely offline once models are downloaded.

### Q: How much does this cost?
**A**: Ollama is free. Cloud providers charge per token/request. See pricing sections above.

### Q: What if I run out of credits?
**A**: Switch to a different provider or use Ollama as a free fallback.

---

## Support

For issues or questions:
- **Ollama**: https://github.com/ollama/ollama/issues
- **OpenAI**: https://help.openai.com
- **Anthropic**: https://support.anthropic.com
- **Google Gemini**: https://developers.google.com/support

---

**Last Updated**: October 2025
**Version**: HJ Chat UI v2.0 with Multi-Provider Support
