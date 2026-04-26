---
description: Show Claude Code spend (today / week / month / all-time) by model and tool.
allowed-tools: ["Bash"]
---

Run the following Bash command and show its full output to the user verbatim. Do not summarize.

```bash
node -e "
const fs=require('fs'),os=require('os'),path=require('path');
const f=path.join(os.homedir(),'.claude','cost-tracker','spend.jsonl');
if(!fs.existsSync(f)){console.log('No spend recorded yet. The PreToolUse hook will populate '+f+' on the next tool call.');process.exit(0);}
const rows=fs.readFileSync(f,'utf8').trim().split('\n').filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
const now=Date.now(),DAY=86400000;
const buckets={today:0,week:0,month:0,all:0};
const byModel={},byTool={},bySession={};
let totalIn=0,totalOut=0;
for(const r of rows){
  const t=new Date(r.timestamp).getTime(),age=now-t,c=r.total_cost_usd||0;
  buckets.all+=c;
  if(age<30*DAY)buckets.month+=c;
  if(age<7*DAY)buckets.week+=c;
  if(age<DAY)buckets.today+=c;
  byModel[r.model]=(byModel[r.model]||0)+c;
  byTool[r.tool_name]=(byTool[r.tool_name]||0)+c;
  bySession[r.session_id]=(bySession[r.session_id]||0)+c;
  totalIn+=Number(r.input_tokens)||0;
  totalOut+=Number(r.output_tokens)||0;
}
const fmt=n=>'\$'+n.toFixed(4);
const top=(o,n=5)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,n);
console.log('=== Claude Code Spend ===');
console.log('Today:     '+fmt(buckets.today));
console.log('Week:      '+fmt(buckets.week));
console.log('Month:     '+fmt(buckets.month));
console.log('All-time:  '+fmt(buckets.all));
console.log('Tokens:    '+totalIn.toLocaleString()+' in / '+totalOut.toLocaleString()+' out');
console.log('');
console.log('By model:');
for(const [k,v] of top(byModel,8)) console.log('  '+String(k).padEnd(28)+fmt(v));
console.log('');
console.log('By tool:');
for(const [k,v] of top(byTool,10)) console.log('  '+String(k).padEnd(28)+fmt(v));
console.log('');
console.log('Top sessions:');
for(const [k,v] of top(bySession,5)) console.log('  '+String(k).slice(0,12).padEnd(14)+fmt(v));
console.log('');
console.log('Events tracked: '+rows.length);
"
```

After running, briefly note: "Tracked at ~/.claude/cost-tracker/spend.jsonl. Pricing is approximate — based on the built-in rate table in the hook." Then stop.
