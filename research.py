import ollama

print("AI Research Tool")
print("----------------")

topic = input("Enter research topic: ")

prompt = f"Write a short research summary about {topic}"

response = ollama.chat(
    model="llama3",
    messages=[{"role": "user", "content": prompt}]
)

print("\nResearch Result:\n")
print(response['message']['content'])