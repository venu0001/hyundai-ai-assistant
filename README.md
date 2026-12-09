# Hyundai Automotive AI Assistant (RAG)

AI consultant that answers questions about Hyundai cars using ONLY uploaded PDF brochures.

## Architecture
- Next.js (App Router): UI + API routes (/api/documents/upload, /api/chat)
- Supabase: email/password auth, private `brochures` storage bucket, Postgres tables (`documents`, `document_chunks`) and pgvector similarity search
- Google Gemini API: `gemini-embedding-001` (768-dim embeddings) + a Gemini Flash model for answers
- Vercel: hosting

## Tech Stack
Next.js, TypeScript, Tailwind CSS, Supabase (@supabase/ssr, @supabase/supabase-js), @google/genai, pdf-parse, react-markdown, remark-gfm, rehype-raw, lucide-react

## Local Setup
git clone https://github.com/YOUR_USERNAME/hyundai-ai-assistant.git
cd hyundai-ai-assistant
npm install
# create .env.local with the 4 keys below, then:
npm run dev
# open http://localhost:3000

## Environment Variables
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
GEMINI_API_KEY

## Demo Login
Email: demo@hyundai.com
Password: Demo@1234

## Live App
https://YOUR-PROJECT.vercel.app