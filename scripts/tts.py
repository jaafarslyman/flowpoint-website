import wave, sys
from kokoro_onnx import Kokoro
k = Kokoro(".tmp-tts/kokoro.int8.onnx", ".tmp-tts/voices.bin")
text = ("Here is one sample certificate request. It arrives by email. FlowPoint reads it, "
        "finds the missing fields, and drafts a reply with its sources shown. A person checks "
        "the draft and clicks Approve. Nothing is sent without that approval. The log records "
        "every step, and who approved it. All names, policies, and numbers in this video are "
        "sample data.")
samples, sr = k.create(text, voice="af_heart", speed=0.95)
with wave.open(".tmp-tts/voiceover.wav", "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes((samples * 32767).astype("<i2").tobytes())
print("ok", sr, len(samples) / sr, "seconds")
