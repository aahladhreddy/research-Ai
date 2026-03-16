const express = require("express")
const cors = require("cors")
const axios = require("axios")
const cheerio = require("cheerio")
const { Ollama } = require("ollama")

const ollama = new Ollama()

const app = express()

app.use(cors())
app.use(express.json())
app.use(express.static("public"))

/* WEB SEARCH FUNCTION */

async function searchWeb(query){

    const url = "https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query)
    
    const response = await axios.get(url,{
    headers:{ "User-Agent":"Mozilla/5.0" }
    })
    
    const $ = cheerio.load(response.data)
    
    let links = []
    
    $("a.result__a").each((i,el)=>{
    
    let link = $(el).attr("href")
    
    if(link){
    
    // Extract real URL from DuckDuckGo redirect
    const match = link.match(/uddg=(.*)/)
    
    if(match){
        link = decodeURIComponent(match[1])
        
        // remove DuckDuckGo tracking
        link = link.split("&")[0]
        }
    
    if(links.length < 3){
    links.push(link)
    }
    
    }
    
    })
    
    return links
    
    }

/* GET TEXT FROM WEBPAGE */

async function getPageContent(url){

    try{
    
    const response = await axios.get(url,{
    headers:{ "User-Agent":"Mozilla/5.0" }
    })
    
    const $ = cheerio.load(response.data)
    
    // remove scripts and styles
    $("script, style, noscript").remove()
    
    const text = $("body").text()
    .replace(/\s+/g," ")
    .trim()
    .slice(0,4000)
    
    return text
    
    }catch(err){
    
    console.log("Failed to scrape:", url)
    
    return ""
    
    }
    
    }

/* RESEARCH ROUTE WITH STREAMING */

app.post("/research", async (req,res)=>{

    const topic = req.body.topic
    
    try{
    
    console.log("Searching for:", topic)
    
    const links = await searchWeb(topic)
    
    console.log("Found links:", links)
    
    let combinedText = ""
    
    for(const link of links){
    
        const pages = await Promise.all(
            links.map(link => getPageContent(link))
            )
            
            const combinedText = pages.join("\n\n")
    
    console.log("Scraped text length:", combinedText.length)
    
    /* STREAMING HEADERS */
    
    res.setHeader("Content-Type","text/plain")
    
    
    const response = await ollama.chat({
        model: "llama3",
        messages: [
        {
        role: "system",
        content: "You are a research assistant that summarizes web research."
        },
        {
        role: "user",
        content:
        "Topic: " + topic +
        "\n\nSummarize the following research text clearly:\n\n" +
        combinedText
        }
        ]
        })
        
        // send the result to frontend
        res.write(response.message.content)
        
        res.end()
    
    }catch(error){
    
    console.log(error)
    
    res.write("Error: " + error.message)
    res.end()
    
    }
    
    })

app.listen(3000, ()=>{
console.log("Server running on http://localhost:3000")
})