# How to Use MCP Servers - Complete User Guide

**What are MCPs?** MCP (Model Context Protocol) servers give your AI assistant special abilities to interact with files, databases, cloud services, and more. Think of them as superpowers for your AI!

---

## 🎯 Quick Start: Your First MCP Command

You already have 2 MCPs active:
1. **Local File System** - Access your computer files
2. **Memory** - Remember things across conversations

### Try This Now:

Just type in the chat:
```
Show me what files are on my Desktop
```

or

```
List the files in my Documents folder
```

The AI will use the **File System MCP** to access your files and show you the results!

---

## 📁 Using the File System MCP

### What You Can Do:
- List files and folders
- Read file contents
- Create new files
- Edit existing files
- Delete files
- Search for files
- Get file information

### Example Commands:

**List Files:**
```
Show me all files on my Desktop
List everything in my Documents folder
What files are in C:\Users\ASHSS\Downloads?
```

**Read Files:**
```
Read the file "notes.txt" from my Desktop
Show me what's in "report.docx" in Documents
Open and read C:\Users\ASHSS\Desktop\todo.txt
```

**Create Files:**
```
Create a new file called "shopping_list.txt" on my Desktop with:
- Milk
- Eggs
- Bread
```

**Edit Files:**
```
Add "- Coffee" to my shopping_list.txt file
Update my notes.txt and add today's date at the top
```

**Search Files:**
```
Find all PDF files on my Desktop
Search for files containing "invoice" in my Documents
List all Excel files in my Downloads folder
```

**File Info:**
```
What's the size of report.pdf?
When was notes.txt last modified?
Show me details about image.jpg
```

**Delete Files:**
```
Delete the old_file.txt from my Desktop
Remove test.docx from Downloads
```

---

## 🧠 Using the Memory MCP

### What It Does:
Remembers important information across your chat sessions so you don't have to repeat yourself.

### Example Commands:

**Store Information:**
```
Remember that my favorite color is blue
Store this: My work email is user@company.com
Remember I prefer Python for coding projects
```

**Recall Information:**
```
What's my favorite color?
What email did I give you?
What do you remember about my coding preferences?
```

**List Memories:**
```
What do you remember about me?
Show me everything you've stored
List all memories
```

**Clear Memories:**
```
Forget my favorite color
Clear all stored information
Delete what you know about my email
```

---

## 🐙 Using GitHub MCP (If Enabled)

### What You Can Do:
- Browse repositories
- Read code files
- Create/edit issues
- Review pull requests
- Search code

### Example Commands:

**Repository Info:**
```
Show me my GitHub repositories
List repos for user/organization
What's in the README of my-repo?
```

**Browse Code:**
```
Show me the main.py file in my-project repo
List files in the src folder of my-repo
```

**Issues:**
```
Create a new issue in my-repo: "Fix bug in login"
Show open issues in my-project
Close issue #42 in my-repo
```

**Pull Requests:**
```
List open pull requests in my-repo
Show me PR #15 in my-project
```

**Search:**
```
Search for "authentication" in my code
Find all files using React in my-repo
```

---

## 🗄️ Using PostgreSQL MCP (If Enabled)

### What You Can Do:
- Query databases
- Insert data
- Update records
- Delete records
- View table structure

### Example Commands:

**Query Data:**
```
Show me all users from the database
SELECT * FROM customers WHERE city = 'New York'
Count how many orders we have
```

**Insert Data:**
```
Add a new user: John Doe, email: john@example.com
INSERT INTO products (name, price) VALUES ('Widget', 29.99)
```

**Update Data:**
```
Update user ID 5 to set email to newemail@example.com
Change the price of product "Widget" to 24.99
```

**Delete Data:**
```
Delete user with ID 10
Remove all orders older than 2020
```

**Database Info:**
```
Show me all tables in the database
Describe the structure of the users table
What columns does the orders table have?
```

---

## 💬 Using Slack MCP (If Enabled)

### What You Can Do:
- Send messages
- Read channel messages
- List channels
- Post to specific channels

### Example Commands:

**Send Messages:**
```
Send a message to #general: "Meeting at 3pm"
Post to #dev-team: "Build completed successfully"
```

**Read Messages:**
```
Show me recent messages from #general
What are the latest posts in #announcements?
```

**Channels:**
```
List all Slack channels
What channels am I in?
```

**Direct Messages:**
```
Send a DM to @john: "Can we talk about the project?"
```

---

## 📄 Using OneDrive MCP (If Enabled)

### Local OneDrive Folder:

Same commands as File System, just specify OneDrive:
```
Show me files in my OneDrive
Read document.docx from OneDrive
Create a note in my OneDrive folder
```

### Cloud OneDrive API:

```
List my OneDrive files
Show me recent files in OneDrive
Search OneDrive for "budget"
Share link for report.pdf in OneDrive
```

---

## 🔍 Using Brave Search MCP (If Enabled)

### What You Can Do:
- Search the web
- Get news
- Find images

### Example Commands:

**Web Search:**
```
Search the web for "Python tutorials"
Find information about machine learning
Look up "best restaurants in Seattle"
```

**News:**
```
Get latest news about technology
Show me today's headlines
Find news about AI developments
```

**Images:**
```
Search for images of "sunset beach"
Find pictures of "modern architecture"
```

---

## 🤖 Using Puppeteer MCP (If Enabled)

### What You Can Do:
- Open websites
- Take screenshots
- Extract data
- Fill forms
- Click buttons

### Example Commands:

**Navigate:**
```
Open the website example.com
Go to google.com and search for "AI"
```

**Screenshots:**
```
Take a screenshot of github.com
Capture the homepage of example.com
```

**Scrape Data:**
```
Get all the links from example.com
Extract the main heading from the website
```

**Interact:**
```
Fill the search box on google.com with "AI"
Click the login button on example.com
```

---

## 🧩 Using Sequential Thinking MCP (If Enabled)

### What It Does:
Makes the AI think more carefully through complex problems step-by-step.

### Example Commands:

**Problem Solving:**
```
Help me solve this math problem step by step: [problem]
Plan how to build a web application
Think through this business decision: [details]
```

**Planning:**
```
Create a detailed plan for learning Python
Break down this project into steps: [project]
```

**Analysis:**
```
Analyze this data and explain your reasoning: [data]
Evaluate the pros and cons of this approach: [approach]
```

The AI will show you its thinking process!

---

## ⚡ Using Everything Search MCP (If Enabled)

### What You Can Do:
- Ultra-fast file search across entire PC
- Find files instantly by name
- Advanced search patterns

### Example Commands:

**Quick Search:**
```
Find all PDF files on my computer
Search for files named "invoice"
Locate all images from 2024
```

**Advanced Search:**
```
Find files larger than 100MB
Search for Excel files modified this week
Locate all videos in my user folder
```

**Patterns:**
```
Find all files ending in .txt
Search for files starting with "report"
Locate files containing "2024" in the name
```

---

## 💡 Pro Tips

### 1. **Be Specific:**
Instead of: "Show me files"
Better: "Show me PDF files on my Desktop from this month"

### 2. **Chain Commands:**
```
Read the file todo.txt and create a new file called done.txt 
with the completed items from that list
```

### 3. **Use Natural Language:**
The AI understands natural requests:
```
Could you please check my Downloads folder and tell me 
what the largest file is?
```

### 4. **Ask for Confirmation:**
```
Before deleting anything, show me what will be deleted first
```

### 5. **Save Results:**
```
Search my Documents for "budget" and save the list of 
files to search_results.txt
```

---

## 🎨 Common Use Cases

### File Management:
```
1. "Organize my Downloads folder by file type"
2. "Find duplicate files on my Desktop"
3. "Create a backup of important documents"
4. "List all large files taking up space"
```

### Coding Projects:
```
1. "Show me all Python files in my project"
2. "Create a new React component in src/components"
3. "Find all TODO comments in my code"
4. "List recent changes to main.py"
```

### Document Work:
```
1. "Read my meeting_notes.txt and summarize"
2. "Create a report template in my Documents"
3. "Find all invoices from 2024"
4. "Combine all .txt files into one document"
```

### Data Analysis:
```
1. "Read data.csv and show me statistics"
2. "Query the database for sales trends"
3. "Find patterns in my project logs"
4. "Export database query to Excel file"
```

---

## 🚨 Important Safety Notes

### The AI Will Ask Before:
- ✅ Deleting files
- ✅ Modifying important files
- ✅ Running destructive commands
- ✅ Accessing sensitive data

### Protected Paths:
These are blocked for safety:
- ❌ C:\Windows\System32
- ❌ C:\Program Files
- ❌ System critical folders

### Best Practices:
1. **Always review** before confirming deletions
2. **Backup important files** before bulk operations
3. **Test commands** on sample data first
4. **Be specific** about file paths
5. **Check results** after operations

---

## 🔧 Troubleshooting

### "I don't have permission to access that"
**Solution:** MCP can only access folders you've configured. Check `mcp-config.json` for allowed paths.

### "File not found"
**Solution:** 
- Use full path: `C:\Users\ASHSS\Desktop\file.txt`
- Or specify folder: "in my Desktop folder"
- Check spelling and file extension

### "MCP server is not responding"
**Solution:**
1. Check if server is enabled in settings
2. Restart the app
3. Check mcp.log for errors

### "This operation is not allowed"
**Solution:** Some operations require confirmation. The AI will ask you to confirm before proceeding.

---

## 📊 Checking Active MCPs

### To see what's available:
```
What MCP servers do you have access to?
What tools are available to you?
List your capabilities
```

The AI will tell you which MCPs are active and what each can do!

---

## 🎓 Learning Path

### Beginner:
1. **Week 1:** File System basics (list, read files)
2. **Week 2:** Memory (store and recall info)
3. **Week 3:** Simple file operations (create, edit)

### Intermediate:
1. **Week 4:** Search and filter files
2. **Week 5:** Batch operations
3. **Week 6:** OneDrive integration

### Advanced:
1. **Week 7:** Database queries (PostgreSQL)
2. **Week 8:** GitHub integration
3. **Week 9:** Web automation (Puppeteer)
4. **Week 10:** Custom workflows

---

## 🌟 Example Workflows

### Daily Standup Assistant:
```
1. "Read my yesterday.txt file"
2. "Remind me what I worked on"
3. "Create today.txt with my tasks for today"
4. "Post to #dev-team: 'Starting work on [task]'"
```

### Research Assistant:
```
1. "Search the web for [topic]"
2. "Save the results to research.txt"
3. "Summarize the key points"
4. "Remember the key findings for later"
```

### Code Review Helper:
```
1. "Show me recent changes to main.py"
2. "List all TODO comments in the project"
3. "Create an issue for each TODO"
4. "Post to #dev-team with the summary"
```

### Data Backup:
```
1. "List all important documents from this week"
2. "Copy them to my OneDrive backup folder"
3. "Create a backup_log.txt with the list"
4. "Remember the backup date"
```

---

## 📱 Quick Reference Card

### Most Used Commands:

| Task | Command |
|------|---------|
| List files | `Show me files in [folder]` |
| Read file | `Read [filename]` |
| Create file | `Create [filename] with [content]` |
| Search | `Find files containing [term]` |
| Remember | `Remember that [info]` |
| Recall | `What do you remember about [topic]?` |
| Database query | `SELECT * FROM [table]` |
| Web search | `Search for [term]` |
| Screenshot | `Take screenshot of [url]` |

---

## 🎯 Next Steps

1. **Start Simple:** Try listing files first
2. **Practice:** Use 2-3 commands daily
3. **Experiment:** Try different phrasings
4. **Combine:** Chain multiple operations
5. **Automate:** Create workflows for repeated tasks

---

## 💬 Need Help?

Just ask in the chat:
```
How do I [task]?
Show me an example of [operation]
What can you do with [MCP name]?
Help me [goal]
```

The AI will guide you through the process!

---

## 🎉 You're Ready!

Start with simple commands and gradually explore more features. The AI is smart enough to understand natural language, so just describe what you want to do!

**First command to try:**
```
Show me what files are on my Desktop
```

Good luck! 🚀

---

*Remember: All MCPs work together. You can use multiple MCPs in a single conversation to accomplish complex tasks!*
