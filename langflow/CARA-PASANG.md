# Flow Langflow — Triage IT Analyst

`triage-it-analyst-flow.json` adalah ekspor flow yang dipakai Mode AI di aplikasi.
Graf: `Chat Input → OpenAI (OpenCode Go, glm-5.3) → Chat Output`.
API key **sudah dikosongkan** di file ini.

## Cara memasang

1. Buka Langflow (desktop atau `langflow run`), tunggu `http://127.0.0.1:7860` siap.
2. **Import** `triage-it-analyst-flow.json`.
3. Buka node **OpenAI**:
   - `OpenAI API Base` = `https://opencode.ai/zen/go/v1`
   - `OpenAI API Key` = key OpenCode Go kamu (atau variabel global)
   - `Model Name` = `deepseek-v4.1-flash`
   - `Model Kwargs` = `{"default_headers": {"x-opencode-session": "langflow-capstone"}, "reasoning_effort": "medium"}`
4. Simpan, klik **Playground**, kirim satu keluhan. Contoh yang terbukti:

   > "Printer lab 2 gak mau nyetak, semua guru tidak bisa cetak soal ujian besok"

   Jawaban yang diharapkan: 2 kalimat bahasa Indonesia berisi kategori, alasan prioritas, dan langkah
   pertama.

## Kalau muncul error

| Error | Penyebab | Solusi |
|---|---|---|
| `requires an API key` / 403 | auto-login butuh key | set `LANGFLOW_SKIP_AUTH_AUTO_LOGIN=true` di `.env` Langflow, restart |
| `Refusing to send a server-provisioned API credential to the non-default endpoint` | host belum diizinkan | set `LANGFLOW_PROVIDER_CREDENTIAL_ALLOWED_HOSTS=opencode.ai` |
| `Request is missing x-opencode-session` | header wajib gateway | isi `Model Kwargs` seperti langkah 3 |
| timeout di aplikasi | model lambat | aplikasi memakai timeout 12 s dan tetap jalan dengan aturan tetap |

## Endpoint yang dipakai aplikasi

```
POST http://127.0.0.1:7860/api/v1/run/<FLOW_ID>?stream=false
body: {"input_value": "Keluhan: ... Kategori: ... Prioritas: ... SLA: ...",
       "input_type": "chat", "output_type": "chat"}
jawaban: outputs[0].outputs[0].results.message.text
```

Catatan: Langflow adalah **bonus**, bukan syarat capstone (track wajib = IBM Bob). Aplikasi tetap
100% berfungsi kalau Langflow tidak dipasang.
