import{e as Z}from"./chunk-65QTY233.js";function X(a,e){return a.gates.find(t=>t.id===e)?.status??"WARN"}function M(a,e,t=2){let r=t===1?1:2,s=X(e,"SCHEMA_MIGRATION_LOCK"),l=X(e,"CANARY_BLAST_RADIUS"),o=X(e,"FREEZE_QUORUM_GUARD"),i=[],f=[];i.push({id:a.trainId,label:a.trainId,kind:"train",status:s,x:110,y:88,meta:`${a.jiraIssueKey} \xB7 ${a.schemaMigration.strategy}`}),i.push({id:a.canary.flagKey,label:a.canary.flagKey,kind:"flag",status:l,x:110,y:212,meta:`${a.canary.stagePercent}% ring \xB7 +${e.p99DeltaMs}ms p99`}),i.push({id:a.serviceGraphNodeId,label:a.serviceId,kind:"service",status:e.verdict==="READY_TO_ADVANCE"?"PASS":l,x:360,y:150,meta:`${a.environment} \xB7 ${a.teamGraphNodeId}`}),f.push({from:a.trainId,to:a.serviceGraphNodeId,label:s==="FAIL"?"DDL BLOCK":"deploy",status:s}),f.push({from:a.canary.flagKey,to:a.serviceGraphNodeId,label:`${a.canary.stagePercent}% canary`,status:l});let p=a.downstreamDependents,d=p.length,h=new Map;if(p.forEach((m,b)=>{let B=d===1?150:62+Math.round(b*176/Math.max(1,d-1)),u=m.tier==="TIER_0"&&e.blastRadiusScore>=65||m.coupling==="SHARED_DB"&&s==="FAIL"?"FAIL":m.tier==="TIER_0"&&e.blastRadiusScore>=38?"WARN":"PASS";i.push({id:m.graphNodeId,label:m.serviceName,kind:"dependent",tier:m.tier,status:u,x:620,y:B,meta:`${m.tier} \xB7 ${m.coupling} \xB7 ${m.rpmSharePct}% RPM`}),f.push({from:a.serviceGraphNodeId,to:m.graphNodeId,label:`${m.coupling} (${m.rpmSharePct}%)`,status:u});let A=h.get(m.teamGraphNodeId),C=k=>k==="FAIL"?2:k==="WARN"?1:0;(!A||C(u)>C(A.worstStatus))&&h.set(m.teamGraphNodeId,{teamName:m.teamName,teamGraphNodeId:m.teamGraphNodeId,worstStatus:u})}),r===2){let m=Array.from(h.values());m.forEach((b,B)=>{let u=m.length===1?150:72+Math.round(B*156/Math.max(1,m.length-1)),A=o==="FAIL"&&b.worstStatus==="FAIL"?"FAIL":b.worstStatus;i.push({id:b.teamGraphNodeId,label:b.teamName,kind:"team",status:A,x:830,y:u,meta:`${b.teamGraphNodeId}`});for(let C of p)C.teamGraphNodeId===b.teamGraphNodeId&&f.push({from:C.graphNodeId,to:b.teamGraphNodeId,label:"owns",status:A})})}let w=p.filter(m=>m.tier==="TIER_0").length,R=Array.from(h.values()).map(m=>m.teamName);return{trainId:a.trainId,rootServiceGraphId:a.serviceGraphNodeId,blastRadiusScore:e.blastRadiusScore,tier0ImpactCount:w,affectedTeams:R,nodes:i,edges:f}}var me=new Uint32Array([1116352408,1899447441,3049323471,3921009573,961987163,1508970993,2453635748,2870763221,3624381080,310598401,607225278,1426881987,1925078388,2162078206,2614888103,3248222580,3835390401,4022224774,264347078,604807628,770255983,1249150122,1555081692,1996064986,2554220882,2821834349,2952996808,3210313671,3336571891,3584528711,113926993,338241895,666307205,773529912,1294757372,1396182291,1695183700,1986661051,2177026350,2456956037,2730485921,2820302411,3259730800,3345764771,3516065817,3600352804,4094571909,275423344,430227734,506948616,659060556,883997877,958139571,1322822218,1537002063,1747873779,1955562222,2024104815,2227730452,2361852424,2428436474,2756734187,3204031479,3329325298]);function D(a,e){return a>>>e|a<<32-e}function j(a){let e=new TextEncoder().encode(a),t=e.length*8,r=Math.ceil((e.length+9)/64)*64,s=new Uint8Array(r);s.set(e),s[e.length]=128;let l=new DataView(s.buffer);l.setUint32(r-8,Math.floor(t/4294967296),!1),l.setUint32(r-4,t>>>0,!1);let o=new Uint32Array([1779033703,3144134277,1013904242,2773480762,1359893119,2600822924,528734635,1541459225]),i=new Uint32Array(64);for(let f=0;f<r;f+=64){for(let u=0;u<16;u++)i[u]=l.getUint32(f+u*4,!1);for(let u=16;u<64;u++){let A=D(i[u-15],7)^D(i[u-15],18)^i[u-15]>>>3,C=D(i[u-2],17)^D(i[u-2],19)^i[u-2]>>>10;i[u]=i[u-16]+A+i[u-7]+C>>>0}let[p,d,h,w,R,m,b,B]=o;for(let u=0;u<64;u++){let A=D(R,6)^D(R,11)^D(R,25),C=R&m^~R&b,k=B+A+C+me[u]+i[u]>>>0,g=D(p,2)^D(p,13)^D(p,22),v=p&d^p&h^d&h,S=g+v>>>0;B=b,b=m,m=R,R=w+k>>>0,w=h,h=d,d=p,p=k+S>>>0}o[0]=o[0]+p>>>0,o[1]=o[1]+d>>>0,o[2]=o[2]+h>>>0,o[3]=o[3]+w>>>0,o[4]=o[4]+R>>>0,o[5]=o[5]+m>>>0,o[6]=o[6]+b>>>0,o[7]=o[7]+B>>>0}return Array.from(o).map(f=>f.toString(16).padStart(8,"0")).join("")}var O="0000000000000000000000000000000000000000000000000000000000000000";function z(a){return JSON.stringify({seq:a.seq,trainId:a.trainId,jiraIssueKey:a.jiraIssueKey,controlAction:a.controlAction,verdict:a.verdict,readinessScore:a.readinessScore,rollbackTargetSha:a.rollbackTargetSha,flagKey:a.flagKey,actorId:a.actorId,actorName:a.actorName,actorRole:a.actorRole,rationale:a.rationale,recordedAtUtc:a.recordedAtUtc,prevHash:a.prevHash})}function re(a){let e={};for(let t of a)if(t.trainId==="TRAIN-2026.12.03-B"){let r={seq:1,trainId:t.trainId,jiraIssueKey:t.jiraIssueKey,controlAction:"approve_canary",verdict:"READY_TO_ADVANCE",readinessScore:100,rollbackTargetSha:t.previousGoodSha,flagKey:t.canary.flagKey,actorId:t.releaseCaptain.accountId,actorName:t.releaseCaptain.displayName,actorRole:t.releaseCaptain.role,rationale:"Expand-contract migration dry-run exited 0; 5% canary within +3ms p99 SLA and 2/2 quorum approved.",recordedAtUtc:"2026-12-03T10:14:00Z",prevHash:O};e[t.trainId]=[{...r,hash:j(z(r))}]}else if(t.trainId==="TRAIN-2026.12.03-A"){let r={seq:1,trainId:t.trainId,jiraIssueKey:t.jiraIssueKey,controlAction:"hold_migration",verdict:"BLOCKED_HOLD_MIGRATION",readinessScore:14,rollbackTargetSha:t.previousGoodSha,flagKey:t.canary.flagKey,actorId:t.onCallOwner.accountId,actorName:t.onCallOwner.displayName,actorRole:t.onCallOwner.role,rationale:"Blocked destructive DROP_COLUMN migration and froze 25% canary during PEAK_CHECKOUT_WINDOW_UTC.",recordedAtUtc:"2026-12-03T15:21:00Z",prevHash:O};e[t.trainId]=[{...r,hash:j(z(r))}]}else e[t.trainId]=[];return e}function I(a){if(a.length===0)return{valid:!0,entryCount:0,brokenAtSeq:null,reason:"No rollback receipts recorded yet.",latestHash:O};let e=O;for(let t=0;t<a.length;t++){let r=a[t];if(r.seq!==t+1)return{valid:!1,entryCount:a.length,brokenAtSeq:r.seq,reason:`Sequence gap detected at seq ${r.seq} (expected ${t+1}).`,latestHash:r.hash};if(r.prevHash!==e)return{valid:!1,entryCount:a.length,brokenAtSeq:r.seq,reason:`prevHash mismatch at seq ${r.seq}.`,latestHash:r.hash};if(j(z({seq:r.seq,trainId:r.trainId,jiraIssueKey:r.jiraIssueKey,controlAction:r.controlAction,verdict:r.verdict,readinessScore:r.readinessScore,rollbackTargetSha:r.rollbackTargetSha,flagKey:r.flagKey,actorId:r.actorId,actorName:r.actorName,actorRole:r.actorRole,rationale:r.rationale,recordedAtUtc:r.recordedAtUtc,prevHash:r.prevHash}))!==r.hash)return{valid:!1,entryCount:a.length,brokenAtSeq:r.seq,reason:`SHA-256 digest tampered at seq ${r.seq}.`,latestHash:r.hash};e=r.hash}return{valid:!0,entryCount:a.length,brokenAtSeq:null,reason:`All ${a.length} receipt(s) verified against FIPS 180-4 SHA-256 chain.`,latestHash:a[a.length-1].hash}}function oe(a,e,t,r){let s=r.rationale.trim(),l=r.actorId.trim(),o=r.actorName.trim();if(!l||!o)return{ok:!1,error:"actorId and actorName are required to record a rollback receipt.",ledger:t,verification:I(t)};if(s.length<10)return{ok:!1,error:"Control rationale must be at least 10 characters.",ledger:t,verification:I(t)};if(r.controlAction==="approve_canary"){if(l===a.author.accountId)return{ok:!1,error:`Separation of duties: train author ${a.author.displayName} cannot execute approve_canary.`,ledger:t,verification:I(t)};if(e.verdict==="BLOCKED_HOLD_MIGRATION")return{ok:!1,error:`Cannot execute approve_canary while train ${a.trainId} has hard blockers (${e.hardBlockers[0]??"gate failure"}).`,ledger:t,verification:I(t)}}let i=I(t);if(!i.valid)return{ok:!1,error:`Existing ledger integrity failure: ${i.reason}`,ledger:t,verification:i};let f=t.length>0?t[t.length-1].hash:O,p={seq:t.length+1,trainId:a.trainId,jiraIssueKey:a.jiraIssueKey,controlAction:r.controlAction,verdict:e.verdict,readinessScore:e.readinessScore,rollbackTargetSha:a.previousGoodSha,flagKey:a.canary.flagKey,actorId:l,actorName:o,actorRole:r.actorRole?.trim()||"Release Captain",rationale:s,recordedAtUtc:r.recordedAtUtc??new Date().toISOString(),prevHash:f},d={...p,hash:j(z(p))},h=[...t,d];return{ok:!0,ledger:h,verification:I(h)}}function ne(a){if(a.length===0)return a;let e=a.map(t=>({...t}));return e[0].rationale=`${e[0].rationale} [TAMPERED_CHECK]`,e}function se(a,e,t,r){let s=e.gates.map(o=>`- **${o.title}** [${o.status} ${o.score}/${o.weight}]: ${o.summary}`).join(`
`),l=r.length>0?`Latest Receipt #${r[r.length-1].seq} (${r[r.length-1].controlAction}) \xB7 SHA-256 \`${r[r.length-1].hash.slice(0,16)}...\``:"No SHA-256 control receipt recorded yet.";return[`# ReleaseGate Rovo Brief \u2014 ${a.trainId} (${a.jiraIssueKey})`,"",`- **Title:** ${a.title}`,`- **Service:** \`${a.serviceId}\` (${a.environment}) \xB7 \`${a.serviceGraphNodeId}\``,`- **Verdict:** \`${e.verdict}\` \xB7 Readiness \`${e.readinessScore}/100\` \xB7 Blast Radius \`${e.blastRadiusScore}/100\``,`- **Recommended MCP Control:** \`${e.recommendedControl}\``,`- **Rollback Target:** \`${a.previousGoodSha}\` \xB7 Flag \`${a.canary.flagKey}\``,`- **Affected Teamwork Graph Teams (${t.affectedTeams.length}):** ${t.affectedTeams.join(", ")}`,"","## Hard Release Gates",s,"","## Rollback Receipt Ledger",l].join(`
`)}function ie(a,e,t,r){let s=e.gates.map(o=>({type:"listItem",content:[{type:"paragraph",content:[{type:"text",text:`${o.title} [${o.status} ${o.score}/${o.weight}]: `,marks:[{type:"strong"}]},{type:"text",text:o.summary}]}]})),l=r[r.length-1];return{version:1,type:"doc",content:[{type:"heading",attrs:{level:3},content:[{type:"text",text:`ReleaseGate Rovo \u2014 ${a.trainId} (${a.jiraIssueKey})`}]},{type:"paragraph",content:[{type:"text",text:`Verdict: ${e.verdict} | Readiness: ${e.readinessScore}/100 | Blast Radius: ${e.blastRadiusScore}/100 | Recommended Control: ${e.recommendedControl}`}]},{type:"bulletList",content:s},{type:"paragraph",content:[{type:"text",text:`Teamwork Graph Teams (${t.affectedTeams.join(", ")}) | Rollback SHA ${a.previousGoodSha} | ${l?`Receipt #${l.seq} SHA-256 ${l.hash.slice(0,16)}...`:"No receipt yet"}`}]}]}}var ue=[{trainId:"TRAIN-2026.12.03-A",jiraIssueKey:"REL-804",projectKey:"REL",repoName:"acme/commerce-monorepo",commitSha:"7c4a91e",previousGoodSha:"4b2d80c",title:"Checkout Ledger v4.18 \u2014 Drop Legacy Token Column & Partition Orders",environment:"production-us-east",serviceId:"checkout-core",serviceGraphNodeId:"tg:service:checkout-core",teamGraphNodeId:"tg:team:checkout-platform",author:{accountId:"usr-dev-marcus",displayName:"Marcus Chen",role:"Staff Payments Engineer",graphNodeId:"tg:user:marcus-chen"},releaseCaptain:{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova"},onCallOwner:{accountId:"usr-sre-priya",displayName:"Priya Nair",role:"On-Call Service Owner",graphNodeId:"tg:user:priya-nair"},schemaMigration:{migrationId:"20261203_04_drop_legacy_token",strategy:"DROP_COLUMN",ddlPreview:"ALTER TABLE checkout_orders DROP COLUMN legacy_payment_token;",forwardDryRunExitCode:0,backwardDryRunExitCode:2,dualReadWindowHours:0,affectedTables:["checkout_orders","payment_intents"]},canary:{flagKey:"ff.checkout.ledger_v4_18",stagePercent:25,baselineP99Ms:112,canaryP99Ms:168,errorBudgetBurnPctPerHr:6.4,errorRatePct:.92,instantKillSwitchVerified:!0},downstreamDependents:[{serviceId:"payment-gateway",serviceName:"Payment Gateway",teamName:"Payments Core",graphNodeId:"tg:service:payment-gateway",teamGraphNodeId:"tg:team:payments-core",tier:"TIER_0",rpmSharePct:68,coupling:"SYNC_RPC"},{serviceId:"fraud-scoring",serviceName:"Fraud Risk Engine",teamName:"Trust & Risk",graphNodeId:"tg:service:fraud-scoring",teamGraphNodeId:"tg:team:trust-risk",tier:"TIER_0",rpmSharePct:44,coupling:"SYNC_RPC"},{serviceId:"invoice-ledger",serviceName:"Invoice Ledger",teamName:"FinOps Platform",graphNodeId:"tg:service:invoice-ledger",teamGraphNodeId:"tg:team:finops-platform",tier:"TIER_1",rpmSharePct:29,coupling:"SHARED_DB"}],freezePolicy:{evaluatedAtUtc:"2026-12-03T15:20:00Z",activeFreezeWindow:"PEAK_CHECKOUT_WINDOW_UTC (14:00-18:00 UTC)",inFreezeWindow:!0,peakTrafficLoadPct:87,quorumApprovals:[{accountId:"usr-dev-marcus",displayName:"Marcus Chen",role:"Train Author",graphNodeId:"tg:user:marcus-chen",approvedAtUtc:"2026-12-03T15:10:00Z"}]},confluenceAdrPageId:"CONF-ADR-804",confluenceRunbookPageId:"CONF-RB-804"},{trainId:"TRAIN-2026.12.03-B",jiraIssueKey:"REL-809",projectKey:"REL",repoName:"acme/commerce-monorepo",commitSha:"9f1e20a",previousGoodSha:"6d0a44b",title:"Identity Edge Session Cache \u2014 Expand-Contract Dual-Write Rollout",environment:"production-eu-west",serviceId:"auth-edge-gateway",serviceGraphNodeId:"tg:service:auth-edge-gateway",teamGraphNodeId:"tg:team:identity-edge",author:{accountId:"usr-dev-liam",displayName:"Liam O'Connor",role:"Principal Auth Engineer",graphNodeId:"tg:user:liam-oconnor"},releaseCaptain:{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova"},onCallOwner:{accountId:"usr-sre-kenji",displayName:"Kenji Sato",role:"On-Call Service Owner",graphNodeId:"tg:user:kenji-sato"},schemaMigration:{migrationId:"20261203_02_expand_session_v2",strategy:"ZERO_DOWNTIME_EXPAND_CONTRACT",ddlPreview:"ALTER TABLE edge_sessions ADD COLUMN token_hash_v2 VARCHAR(64) NULL;",forwardDryRunExitCode:0,backwardDryRunExitCode:0,dualReadWindowHours:48,affectedTables:["edge_sessions"]},canary:{flagKey:"ff.auth.edge_session_v2",stagePercent:5,baselineP99Ms:38,canaryP99Ms:41,errorBudgetBurnPctPerHr:.8,errorRatePct:.04,instantKillSwitchVerified:!0},downstreamDependents:[{serviceId:"checkout-core",serviceName:"Checkout Core",teamName:"Checkout Platform",graphNodeId:"tg:service:checkout-core",teamGraphNodeId:"tg:team:checkout-platform",tier:"TIER_0",rpmSharePct:52,coupling:"SYNC_RPC"},{serviceId:"mobile-bff",serviceName:"Mobile BFF",teamName:"Client Experience",graphNodeId:"tg:service:mobile-bff",teamGraphNodeId:"tg:team:client-experience",tier:"TIER_1",rpmSharePct:31,coupling:"SYNC_RPC"}],freezePolicy:{evaluatedAtUtc:"2026-12-03T10:15:00Z",activeFreezeWindow:null,inFreezeWindow:!1,peakTrafficLoadPct:49,quorumApprovals:[{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova",approvedAtUtc:"2026-12-03T10:05:00Z"},{accountId:"usr-sre-kenji",displayName:"Kenji Sato",role:"On-Call Service Owner",graphNodeId:"tg:user:kenji-sato",approvedAtUtc:"2026-12-03T10:12:00Z"}]},confluenceAdrPageId:"CONF-ADR-809",confluenceRunbookPageId:"CONF-RB-809"},{trainId:"TRAIN-2026.12.03-C",jiraIssueKey:"REL-812",projectKey:"REL",repoName:"acme/commerce-monorepo",commitSha:"3b8d55f",previousGoodSha:"1c7e90d",title:"Ledger Settlement Batcher \u2014 Concurrent Index & 50% Canary Expansion",environment:"production-us-west",serviceId:"ledger-settlement",serviceGraphNodeId:"tg:service:ledger-settlement",teamGraphNodeId:"tg:team:finops-platform",author:{accountId:"usr-dev-sofia",displayName:"Sofia Alvarez",role:"Senior Distributed Systems Engineer",graphNodeId:"tg:user:sofia-alvarez"},releaseCaptain:{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova"},onCallOwner:{accountId:"usr-sre-priya",displayName:"Priya Nair",role:"On-Call Service Owner",graphNodeId:"tg:user:priya-nair"},schemaMigration:{migrationId:"20261203_07_add_settlement_idx",strategy:"ADDITIVE_ONLY",ddlPreview:"CREATE INDEX CONCURRENTLY idx_settlement_batch_utc ON settlements (batch_utc);",forwardDryRunExitCode:0,backwardDryRunExitCode:0,dualReadWindowHours:24,affectedTables:["settlements"]},canary:{flagKey:"ff.ledger.settlement_batcher_v3",stagePercent:50,baselineP99Ms:145,canaryP99Ms:174,errorBudgetBurnPctPerHr:2.9,errorRatePct:.28,instantKillSwitchVerified:!0},downstreamDependents:[{serviceId:"payout-dispatcher",serviceName:"Payout Dispatcher",teamName:"FinOps Platform",graphNodeId:"tg:service:payout-dispatcher",teamGraphNodeId:"tg:team:finops-platform",tier:"TIER_1",rpmSharePct:36,coupling:"ASYNC_EVENT"},{serviceId:"tax-reporting",serviceName:"Tax Compliance Ledger",teamName:"Compliance Eng",graphNodeId:"tg:service:tax-reporting",teamGraphNodeId:"tg:team:compliance-eng",tier:"TIER_2",rpmSharePct:18,coupling:"ASYNC_EVENT"}],freezePolicy:{evaluatedAtUtc:"2026-12-03T12:40:00Z",activeFreezeWindow:null,inFreezeWindow:!1,peakTrafficLoadPct:64,quorumApprovals:[{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova",approvedAtUtc:"2026-12-03T12:30:00Z"}]},confluenceAdrPageId:"CONF-ADR-812",confluenceRunbookPageId:"CONF-RB-812"},{trainId:"TRAIN-2026.12.03-D",jiraIssueKey:"REL-815",projectKey:"REL",repoName:"acme/search-platform",commitSha:"e45c11a",previousGoodSha:"c82a03e",title:"Catalog Vector Re-Ranker \u2014 Blocking Table Alter & Unverified Kill Switch",environment:"production-ap-south",serviceId:"search-indexer",serviceGraphNodeId:"tg:service:search-indexer",teamGraphNodeId:"tg:team:discovery-search",author:{accountId:"usr-dev-devon",displayName:"Devon Brooks",role:"Search Infrastructure Engineer",graphNodeId:"tg:user:devon-brooks"},releaseCaptain:{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova"},onCallOwner:{accountId:"usr-sre-kenji",displayName:"Kenji Sato",role:"On-Call Service Owner",graphNodeId:"tg:user:kenji-sato"},schemaMigration:{migrationId:"20261203_09_alter_embedding_type",strategy:"LOCK_TABLE_ALTER",ddlPreview:"ALTER TABLE product_vectors ALTER COLUMN embedding TYPE vector(1536);",forwardDryRunExitCode:0,backwardDryRunExitCode:1,dualReadWindowHours:0,affectedTables:["product_vectors"]},canary:{flagKey:"ff.search.vector_reranker_v2",stagePercent:25,baselineP99Ms:62,canaryP99Ms:96,errorBudgetBurnPctPerHr:3.4,errorRatePct:.45,instantKillSwitchVerified:!1},downstreamDependents:[{serviceId:"storefront-ssr",serviceName:"Storefront SSR",teamName:"Client Experience",graphNodeId:"tg:service:storefront-ssr",teamGraphNodeId:"tg:team:client-experience",tier:"TIER_0",rpmSharePct:58,coupling:"SYNC_RPC"},{serviceId:"recs-feed",serviceName:"Recommendations Feed",teamName:"Discovery ML",graphNodeId:"tg:service:recs-feed",teamGraphNodeId:"tg:team:discovery-ml",tier:"TIER_1",rpmSharePct:24,coupling:"ASYNC_EVENT"}],freezePolicy:{evaluatedAtUtc:"2026-12-03T11:00:00Z",activeFreezeWindow:null,inFreezeWindow:!1,peakTrafficLoadPct:58,quorumApprovals:[{accountId:"usr-cap-elena",displayName:"Elena Rostova",role:"Release Captain",graphNodeId:"tg:user:elena-rostova",approvedAtUtc:"2026-12-03T10:50:00Z"},{accountId:"usr-sre-kenji",displayName:"Kenji Sato",role:"On-Call Service Owner",graphNodeId:"tg:user:kenji-sato",approvedAtUtc:"2026-12-03T10:55:00Z"}]},confluenceAdrPageId:"CONF-ADR-815",confluenceRunbookPageId:"CONF-RB-815"}];function le(){return JSON.parse(JSON.stringify(ue))}function P(a,e){let t=(e??"").trim().toUpperCase();return t?a.find(s=>s.trainId.toUpperCase()===t||s.jiraIssueKey.toUpperCase()===t||s.serviceId.toUpperCase()===t)??a[0]:a[0]}function $(a,e,t){return Math.max(e,Math.min(t,a))}function ge(a){let{schemaMigration:e}=a,t=[],r=30,s="PASS",l=e.strategy==="DROP_COLUMN"||e.strategy==="LOCK_TABLE_ALTER",o=e.ddlPreview.toUpperCase(),i=/\bDROP\s+COLUMN\b/.test(o)||/\bDROP\s+TABLE\b/.test(o)||/\bTRUNCATE\b/.test(o)||/\bALTER\s+COLUMN\b.*\bTYPE\b/.test(o);return(l||i)&&(r-=22,s="FAIL",t.push(`Destructive DDL strategy ${e.strategy} blocks zero-downtime rollout on ${e.affectedTables.join(", ")}.`)),e.forwardDryRunExitCode!==0&&(r-=14,s="FAIL",t.push(`Forward migration dry-run exited ${e.forwardDryRunExitCode}.`)),e.backwardDryRunExitCode!==0&&(r-=16,s="FAIL",t.push(`Backward rollback dry-run exited ${e.backwardDryRunExitCode}; instant schema revert unsafe.`)),e.strategy==="ZERO_DOWNTIME_EXPAND_CONTRACT"&&e.dualReadWindowHours<24&&(r-=6,s==="PASS"&&(s="WARN"),t.push(`Dual-read window ${e.dualReadWindowHours}h is below 24h expand-contract minimum.`)),t.length===0&&t.push(`${e.strategy} verified: forward exit 0, backward exit 0, ${e.dualReadWindowHours}h dual-read window.`),{id:"SCHEMA_MIGRATION_LOCK",title:"Schema & DB Migration Dry-Run Lock",weight:30,score:$(r,0,30),status:s,summary:s==="PASS"?`${e.strategy} safe (${e.migrationId})`:`${e.strategy} locked (${t[0]})`,findings:t,remediation:s==="PASS"?"Migration contract verified for both forward deploy and backward rollback.":"Convert DDL to ZERO_DOWNTIME_EXPAND_CONTRACT with >=24h dual-read window and exit-0 backward dry-run."}}function he(a){let e=a.canary.stagePercent*.32,t=Math.max(0,a.canary.canaryP99Ms-a.canary.baselineP99Ms),r=$(t*.55,0,32),s=$(a.canary.errorBudgetBurnPctPerHr*4.5,0,28),l=0;for(let i of a.downstreamDependents){let f=i.tier==="TIER_0"?9:i.tier==="TIER_1"?5:2.5,p=i.coupling==="SHARED_DB"?1.4:i.coupling==="SYNC_RPC"?1.2:.7;l+=f*p*(.4+i.rpmSharePct/100)}let o=$(l*(.35+a.canary.stagePercent/150),0,32);return Math.round($(e+r+s+o,0,100))}function ye(a){let{canary:e,downstreamDependents:t}=a,r=Math.round((e.canaryP99Ms-e.baselineP99Ms)*10)/10,s=he(a),l=[],o=30,i="PASS";return s>=65?(o-=18,i="FAIL",l.push(`Teamwork Graph blast-radius score ${s}/100 exceeds 65 threshold across ${t.length} downstream services.`)):s>=38&&(o-=8,i="WARN",l.push(`Moderate canary blast-radius score ${s}/100 across ${t.length} downstream services.`)),r>=45?(o-=12,i="FAIL",l.push(`Canary p99 latency regression +${r}ms exceeds +45ms ceiling.`)):r>=20&&(o-=5,i==="PASS"&&(i="WARN"),l.push(`Canary p99 latency +${r}ms requires close telemetry watch.`)),e.errorBudgetBurnPctPerHr>=5?(o-=12,i="FAIL",l.push(`SLO error-budget burn ${e.errorBudgetBurnPctPerHr}%/hr exceeds 5.0%/hr emergency stop.`)):e.errorBudgetBurnPctPerHr>=2.5&&(o-=5,i==="PASS"&&(i="WARN"),l.push(`Elevated error-budget burn ${e.errorBudgetBurnPctPerHr}%/hr.`)),l.length===0&&l.push(`Canary ${e.flagKey} at ${e.stagePercent}%: +${r}ms p99, ${e.errorBudgetBurnPctPerHr}%/hr burn, blast ${s}/100.`),{blastRadiusScore:s,p99DeltaMs:r,gate:{id:"CANARY_BLAST_RADIUS",title:"Progressive Canary Blast-Radius Score",weight:30,score:$(o,0,30),status:i,summary:`Blast ${s}/100 \xB7 ${e.stagePercent}% ring \xB7 +${r}ms p99`,findings:l,remediation:i==="PASS"?"Progressive canary ring is within p99 and Teamwork Graph blast thresholds.":"Throttle canary ring to <=10%, isolate shared-DB dependents, and resolve p99 tail latency."}}}function ve(a){let{freezePolicy:e,author:t}=a,r=new Map,s=!1;for(let d of e.quorumApprovals)d.accountId===t.accountId?s=!0:r.set(d.accountId,d.displayName);let l=r.size,o=s&&l===0,i=[],f=20,p="PASS";return e.inFreezeWindow&&(f-=12,p="FAIL",i.push(`Active UTC freeze window (${e.activeFreezeWindow??"PROD_FREEZE"}) blocks rollout.`)),e.peakTrafficLoadPct>=80&&(f-=6,p==="PASS"&&(p="WARN"),i.push(`Cluster peak-traffic load ${e.peakTrafficLoadPct}% exceeds 80% budget.`)),l<2&&(o?(f-=10,p="FAIL",i.push(`Solo author approval by ${t.displayName} blocked; requires 2 independent quorum sign-offs.`)):(f-=7,p==="PASS"&&(p="WARN"),i.push(`Only ${l}/2 independent on-call/captain quorum approvals recorded.`))),i.length===0&&i.push(`Clear UTC slot (${e.peakTrafficLoadPct}% load) with ${l} independent quorum sign-offs.`),{authorSoloApprovalBlocked:o,independentApproverCount:l,gate:{id:"FREEZE_QUORUM_GUARD",title:"UTC Freeze-Window & On-Call Quorum Guard",weight:20,score:$(f,0,20),status:p,summary:`${l}/2 quorum \xB7 ${e.inFreezeWindow?"IN FREEZE":"UTC CLEAR"}`,findings:i,remediation:p==="PASS"?"Deployment window and two-person quorum policy satisfied.":"Schedule outside UTC freeze window and obtain Release Captain + On-Call Service Owner sign-off."}}}function be(a,e,t){let r=[],s=20,l="PASS";return a.canary.instantKillSwitchVerified||(s-=12,l="FAIL",r.push(`Feature-flag kill switch ${a.canary.flagKey} has not passed dry-run revert verification.`)),(!a.previousGoodSha||a.previousGoodSha===a.commitSha)&&(s-=10,l="FAIL",r.push("Deterministic previousGoodSha rollback target is missing or identical to commitSha.")),t&&!t.valid&&(s-=14,l="FAIL",r.push(`SHA-256 rollback receipt chain invalid at seq ${t.brokenAtSeq}.`)),e.length===0&&(s-=4,l==="PASS"&&(l="WARN"),r.push("No SHA-256 control receipt recorded yet; dispatch MCP control to seal.")),r.length===0&&r.push(`Rollback target ${a.previousGoodSha}, kill-switch verified, ${e.length} SHA-256 receipt(s) intact.`),{id:"ROLLBACK_RECEIPT_MCP",title:"Deterministic Rollback Receipt & MCP Lock",weight:20,score:$(s,0,20),status:l,summary:`Target ${a.previousGoodSha} \xB7 ${e.length} receipt(s) \xB7 ${a.canary.instantKillSwitchVerified?"Kill-switch ready":"Kill-switch unverified"}`,findings:r,remediation:l==="PASS"?"Deterministic rollback target and SHA-256 receipt chain verified.":"Verify feature-flag kill switch and record an immutable SHA-256 receipt via MCP control dispatch."}}function F(a,e=[],t){let r=ge(a),s=ye(a),l=ve(a),o=be(a,e,t),i=[r,s.gate,l.gate,o],f=$(i.reduce((m,b)=>m+b.score,0),0,100),p=i.filter(m=>m.status==="FAIL"),d=i.filter(m=>m.status==="WARN"),h;p.length>0||f<55?h="BLOCKED_HOLD_MIGRATION":d.length>0||f<80?h="CANARY_HOLD_REVIEW":h="READY_TO_ADVANCE";let w;r.status==="FAIL"||h==="BLOCKED_HOLD_MIGRATION"?w="hold_migration":h==="READY_TO_ADVANCE"?w="approve_canary":w="generate_postrelease_check";let R=p.flatMap(m=>m.findings);return{trainId:a.trainId,jiraIssueKey:a.jiraIssueKey,readinessScore:f,blastRadiusScore:s.blastRadiusScore,p99DeltaMs:s.p99DeltaMs,verdict:h,recommendedControl:w,hardBlockers:R,authorSoloApprovalBlocked:l.authorSoloApprovalBlocked,independentApproverCount:l.independentApproverCount,gates:i}}function q(a,e,t=[],r){let s=F(a,t,r),l=JSON.parse(JSON.stringify(a)),o=[];if(e.migrationStrategy&&(l.schemaMigration.strategy=e.migrationStrategy,e.migrationStrategy==="ZERO_DOWNTIME_EXPAND_CONTRACT"?(l.schemaMigration.ddlPreview="ALTER TABLE checkout_orders ADD COLUMN payment_token_v2 VARCHAR(128) NULL; -- expand-contract",l.schemaMigration.dualReadWindowHours=Math.max(24,l.schemaMigration.dualReadWindowHours),l.schemaMigration.backwardDryRunExitCode=0):e.migrationStrategy==="ADDITIVE_ONLY"&&(l.schemaMigration.ddlPreview="CREATE INDEX CONCURRENTLY idx_orders_token_v2 ON checkout_orders (payment_token_v2);",l.schemaMigration.backwardDryRunExitCode=0),o.push(`Migration strategy -> ${e.migrationStrategy}`)),typeof e.backwardDryRunPassed=="boolean"&&(l.schemaMigration.backwardDryRunExitCode=e.backwardDryRunPassed?0:2,o.push(`Backward rollback dry-run -> ${e.backwardDryRunPassed?"EXIT 0":"EXIT 2"}`)),typeof e.canaryStagePercent=="number"&&!Number.isNaN(e.canaryStagePercent)&&(l.canary.stagePercent=$(Math.round(e.canaryStagePercent),1,100),o.push(`Canary ring -> ${l.canary.stagePercent}%`)),typeof e.p99LatencyDeltaMs=="number"&&!Number.isNaN(e.p99LatencyDeltaMs)&&(l.canary.canaryP99Ms=Math.max(l.canary.baselineP99Ms,l.canary.baselineP99Ms+e.p99LatencyDeltaMs),o.push(`p99 latency delta -> +${e.p99LatencyDeltaMs}ms`)),typeof e.errorBudgetBurnPctPerHr=="number"&&!Number.isNaN(e.errorBudgetBurnPctPerHr)&&(l.canary.errorBudgetBurnPctPerHr=$(e.errorBudgetBurnPctPerHr,0,25),o.push(`Error-budget burn -> ${l.canary.errorBudgetBurnPctPerHr}%/hr`)),e.outsideFreezeWindow&&(l.freezePolicy.inFreezeWindow=!1,l.freezePolicy.activeFreezeWindow=null,l.freezePolicy.peakTrafficLoadPct=Math.min(l.freezePolicy.peakTrafficLoadPct,58),o.push("Shifted rollout slot outside UTC freeze window")),e.addIndependentQuorumSignoff){let p=new Set(l.freezePolicy.quorumApprovals.map(d=>d.accountId));for(let d of[l.releaseCaptain,l.onCallOwner])!p.has(d.accountId)&&d.accountId!==l.author.accountId&&(l.freezePolicy.quorumApprovals.push({accountId:d.accountId,displayName:d.displayName,role:d.role,graphNodeId:d.graphNodeId,approvedAtUtc:"2026-12-03T18:05:00Z"}),p.add(d.accountId));o.push("Added independent Release Captain + On-Call quorum sign-offs")}let i=F(l,t,r),f=i.gates.filter(p=>p.status!=="PASS").map(p=>`${p.title}: ${p.remediation}`);return f.length===0&&f.push(`All 4 release gates pass (${i.readinessScore}/100). Dispatch approve_canary via Rovo MCP to mint SHA-256 receipt.`),{trainId:a.trainId,appliedActions:o,before:s,after:i,scoreDelta:i.readinessScore-s.readinessScore,blastDelta:i.blastRadiusScore-s.blastRadiusScore,recommendations:f}}var Ie=["approve_canary","hold_migration","generate_postrelease_check"];function Q(a,e,t){let{trains:r,receipts:s,nowIso:l}=t;if(a==="evaluate-release-train"){let k=typeof e.trainOrIssueKey=="string"?e.trainOrIssueKey:"TRAIN-2026.12.03-A",g=P(r,k),v=s[g.trainId]??[],S=I(v),x=F(g,v,S),y=M(g,x,2);return{ok:!0,tool:a,summary:`${g.trainId} (${g.jiraIssueKey}) scored ${x.readinessScore}/100 \u2014 ${x.verdict}. Blast radius ${x.blastRadiusScore}/100, recommended MCP action: ${x.recommendedControl}.`,reasoningTrace:[`1. Resolved release train ${g.trainId} (${g.jiraIssueKey}) on ${g.serviceGraphNodeId}.`,`2. Checked Schema Migration Lock (${g.schemaMigration.strategy}, backward dry-run exit ${g.schemaMigration.backwardDryRunExitCode}).`,`3. Scored Progressive Canary ${g.canary.flagKey} at ${g.canary.stagePercent}% (+${x.p99DeltaMs}ms p99, ${g.canary.errorBudgetBurnPctPerHr}%/hr burn, blast ${x.blastRadiusScore}/100).`,`4. Evaluated UTC freeze guard (inFreeze=${g.freezePolicy.inFreezeWindow}) and ${x.independentApproverCount}/2 independent quorum sign-offs.`,`5. Verified SHA-256 rollback receipt chain (${S.entryCount} entries, valid=${S.valid}) and recommended ${x.recommendedControl}.`],citations:{jiraKeys:[g.jiraIssueKey],confluenceIds:[g.confluenceAdrPageId,g.confluenceRunbookPageId],teamworkGraphNodes:[g.serviceGraphNodeId,g.teamGraphNodeId,...g.downstreamDependents.map(T=>T.graphNodeId)]},data:{train:g,evaluation:x,blast:y,verification:S}}}if(a==="simulate-release-whatif"){let k=typeof e.trainOrIssueKey=="string"?e.trainOrIssueKey:"TRAIN-2026.12.03-A",g=P(r,k),v=s[g.trainId]??[],S=I(v),x=typeof e.migrationStrategy=="string"?e.migrationStrategy.trim().toUpperCase():void 0,y=q(g,{migrationStrategy:x,backwardDryRunPassed:typeof e.backwardDryRunPassed=="boolean"?e.backwardDryRunPassed:void 0,canaryStagePercent:typeof e.canaryStagePercent=="number"?e.canaryStagePercent:void 0,p99LatencyDeltaMs:typeof e.p99LatencyDeltaMs=="number"?e.p99LatencyDeltaMs:void 0,errorBudgetBurnPctPerHr:typeof e.errorBudgetBurnPctPerHr=="number"?e.errorBudgetBurnPctPerHr:void 0,outsideFreezeWindow:!!e.outsideFreezeWindow,addIndependentQuorumSignoff:!!e.addIndependentQuorumSignoff},v,S);return{ok:!0,tool:a,summary:`What-If simulation for ${g.trainId}: readiness ${y.before.readinessScore} -> ${y.after.readinessScore}/100 (${y.before.verdict} -> ${y.after.verdict}), blast ${y.before.blastRadiusScore} -> ${y.after.blastRadiusScore}.`,reasoningTrace:[`1. Snapshotted baseline gates for ${g.trainId} (${y.before.readinessScore}/100, ${y.before.verdict}).`,`2. Applied ${y.appliedActions.length} isolated What-If override(s): ${y.appliedActions.join("; ")||"none"}.`,"3. Re-evaluated all 4 hard gates including Schema Lock, Blast Radius, Freeze/Quorum, and Rollback Receipt.",`4. Computed readiness delta (${y.scoreDelta>=0?`+${y.scoreDelta}`:y.scoreDelta}) and blast delta (${y.blastDelta>=0?`+${y.blastDelta}`:y.blastDelta}).`,`5. Recommended next control: ${y.after.recommendedControl}.`],citations:{jiraKeys:[g.jiraIssueKey],confluenceIds:[g.confluenceAdrPageId,g.confluenceRunbookPageId],teamworkGraphNodes:[g.serviceGraphNodeId,g.teamGraphNodeId]},data:{simulation:y}}}if(a==="inspect-blast-radius"){let k=typeof e.trainOrIssueKey=="string"?e.trainOrIssueKey:"TRAIN-2026.12.03-A",g=typeof e.maxDepth=="number"&&e.maxDepth===1?1:2,v=P(r,k),S=s[v.trainId]??[],x=I(S),y=F(v,S,x),T=M(v,y,g);return{ok:!0,tool:a,summary:`Teamwork Graph blast radius for ${v.serviceId} (${v.trainId}): ${T.blastRadiusScore}/100 across ${T.tier0ImpactCount} Tier-0 dependent(s) and ${T.affectedTeams.length} consumer team(s).`,reasoningTrace:[`1. Anchored graph traversal at ${v.serviceGraphNodeId} (${v.environment}) at depth ${g}.`,`2. Inspected ${v.downstreamDependents.length} downstream Teamwork Graph dependencies (${T.tier0ImpactCount} Tier-0).`,`3. Correlated ${v.canary.stagePercent}% canary ring (+${y.p99DeltaMs}ms p99, ${v.canary.errorBudgetBurnPctPerHr}%/hr SLO burn).`,`4. Aggregated affected consumer teams: ${T.affectedTeams.join(", ")}.`,`5. Built ${T.nodes.length}-node, ${T.edges.length}-edge blast topology.`],citations:{jiraKeys:[v.jiraIssueKey],confluenceIds:[v.confluenceRunbookPageId],teamworkGraphNodes:[v.serviceGraphNodeId,...v.downstreamDependents.map(Y=>Y.graphNodeId),...v.downstreamDependents.map(Y=>Y.teamGraphNodeId)]},data:{blast:T,evaluation:y}}}let o=typeof e.trainOrIssueKey=="string"?e.trainOrIssueKey:"TRAIN-2026.12.03-A",i=P(r,o),f=typeof e.controlAction=="string"?e.controlAction.trim():"hold_migration",p=Ie.includes(f)?f:"hold_migration",d=s[i.trainId]??[],h=I(d),w=F(i,d,h),R=typeof e.actorId=="string"?e.actorId:"",m=typeof e.actorName=="string"?e.actorName:"",b=typeof e.actorRole=="string"?e.actorRole:"Release Captain",B=typeof e.rationale=="string"?e.rationale:"",u=oe(i,w,d,{controlAction:p,actorId:R,actorName:m,actorRole:b,rationale:B,recordedAtUtc:l});if(!u.ok)return{ok:!1,tool:a,summary:u.error??"Control dispatch rejected.",error:u.error,reasoningTrace:[`1. Evaluated ${i.trainId} (${i.jiraIssueKey}) before executing ${p}.`,`2. Checked separation of duties against author ${i.author.graphNodeId} and hard blockers.`,`3. Rejected control dispatch: ${u.error}`],citations:{jiraKeys:[i.jiraIssueKey],confluenceIds:[i.confluenceAdrPageId],teamworkGraphNodes:[i.serviceGraphNodeId,i.author.graphNodeId]},data:{evaluation:w,verification:u.verification}};s[i.trainId]=u.ledger;let A=u.ledger[u.ledger.length-1],C=F(i,u.ledger,u.verification);return{ok:!0,tool:a,summary:`Executed ${p} on ${i.trainId} (${i.jiraIssueKey}); sealed SHA-256 receipt #${A.seq} (${A.hash.slice(0,14)}...).`,reasoningTrace:[`1. Loaded ${i.trainId} (${i.jiraIssueKey}) and verified pre-conditions for ${p}.`,`2. Confirmed independent operator ${m} (${R}) distinct from train author ${i.author.accountId}.`,`3. Bound deterministic rollback SHA ${i.previousGoodSha} and kill switch ${i.canary.flagKey}.`,`4. Minted FIPS 180-4 SHA-256 receipt #${A.seq}: ${A.hash.slice(0,16)}...`,`5. Updated gate evaluation (${C.readinessScore}/100, ${C.verdict}).`],citations:{jiraKeys:[i.jiraIssueKey],confluenceIds:[i.confluenceAdrPageId,i.confluenceRunbookPageId],teamworkGraphNodes:[i.serviceGraphNodeId,i.releaseCaptain.graphNodeId]},data:{receipt:A,ledger:u.ledger,verification:u.verification,evaluation:C}}}var ee=class{constructor(){Z(this,"trains",le());Z(this,"receipts",re(this.trains))}getWorkspaceState(e){let t=P(this.trains,e??"TRAIN-2026.12.03-A"),r={},s={},l={};for(let o of this.trains){let i=this.receipts[o.trainId]??[],f=I(i),p=F(o,i,f);r[o.trainId]=p,s[o.trainId]=M(o,p,2),l[o.trainId]=f}return{mode:"standalone-demo",activeTrainId:t.trainId,activeIssueKey:null,activeProjectKey:null,trains:this.trains,evaluations:r,blastGraphs:s,receipts:this.receipts,ledgerVerifications:l}}},J=null;function Re(){let a=globalThis;return!!(a.__bridge&&a.__bridge.callBridge)}async function ce(){return J||(J=import("./out-FIMHHOLS.js")),J}var N=new ee,L=null;async function G(){if(L!==null)return L;try{if(!Re())return L=!1,!1;let a=await ce(),e=await Promise.race([a.view.getContext(),new Promise(t=>setTimeout(()=>t(null),650))]);L=!!(e&&typeof e=="object")}catch{L=!1}return L}async function K(a,e){let r=await(await ce()).invoke(a,e);return r&&typeof r=="object"&&"body"in r?r.body:r}async function H(a){if(await G())try{return await K("getWorkspaceState",{trainOrIssueKey:a})}catch{}return N.getWorkspaceState(a)}async function de(a,e){if(await G())try{return await K("simulateReleaseWhatIf",{trainOrIssueKey:a,simulation:e})}catch{}let r=P(N.trains,a),s=N.receipts[r.trainId]??[];return q(r,e,s,I(s))}async function W(a,e){if(await G())try{return await K("runMcpTool",{tool:a,args:e})}catch{}return Q(a,e,{trains:N.trains,receipts:N.receipts,nowIso:new Date().toISOString()})}async function pe(a){if(await G())try{return await K("dispatchReleaseControl",a)}catch{}let t=P(N.trains,a.trainOrIssueKey),r=Q("dispatch-release-control",{trainOrIssueKey:t.trainId,controlAction:a.controlAction,actorId:a.actorId,actorName:a.actorName,actorRole:a.actorRole??"Release Captain",rationale:a.rationale},{trains:N.trains,receipts:N.receipts,nowIso:new Date().toISOString()}),s=N.receipts[t.trainId]??[];return{ok:r.ok,error:r.error,ledger:s,verification:I(s)}}async function ae(a){if(await G())try{return await K("exportReleaseBrief",{trainOrIssueKey:a})}catch{}let t=P(N.trains,a),r=N.receipts[t.trainId]??[],s=I(r),l=F(t,r,s),o=M(t,l,2);return{trainId:t.trainId,markdown:se(t,l,o,r),adf:ie(t,l,o,r)}}var n={workspace:null,activeTab:"gates",selectedTrainId:"TRAIN-2026.12.03-A",whatIfInput:{},whatIfResult:null,blastDepth:2,selectedNodeId:null,mcpTool:"evaluate-release-train",mcpResult:null,controlAction:"hold_migration",actorId:"usr-cap-elena",rationale:"Verified release train gates, Teamwork Graph downstream impact, and deterministic rollback target SHA.",postJiraComment:!1,controlFeedback:null,tamperDrillActive:!1,tamperedLedger:null,exportFormat:null,exportText:""};function c(a){return a.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function E(a){return`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${{shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',activity:'<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',lock:'<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',git:'<circle cx="6" cy="6" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 9v6a3 3 0 0 0 3 3h6"/>',terminal:'<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',network:'<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/>',check:'<path d="M20 6 9 17l-5-5"/>',alert:'<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/>',file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/>',rotate:'<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'}[a]}</svg>`}function V(a){return a==="PASS"?"badge-pass":a==="WARN"?"badge-warn":"badge-fail"}function we(a){return a==="PASS"?"pass":a==="WARN"?"warn":"fail"}function te(a){return a==="READY_TO_ADVANCE"?"badge-pass":a==="CANARY_HOLD_REVIEW"?"badge-warn":"badge-fail"}function fe(a){return a==="READY_TO_ADVANCE"?"Ready to advance":a==="CANARY_HOLD_REVIEW"?"Canary hold review":"Blocked \u2014 hold migration"}function Ae(){let a=n.workspace,e=a.trains.find(s=>s.trainId===n.selectedTrainId)??a.trains[0],t=a.evaluations[e.trainId],r=a.receipts[e.trainId]??[];return{train:e,evaluation:t,ledger:r}}function xe(a){return a==="PASS"?{fill:"#ECFDF5",stroke:"#15803D",text:"#14532D"}:a==="WARN"?{fill:"#FFFBEB",stroke:"#B45309",text:"#78350F"}:{fill:"#FEF2F2",stroke:"#B91C1C",text:"#7F1D1D"}}function Ue(a,e){let t=M(a,e,n.blastDepth),r=new Map;for(let o of t.nodes)r.set(o.id,o);let s=t.edges.map(o=>{let i=r.get(o.from),f=r.get(o.to);if(!i||!f)return"";let p=o.status==="FAIL"?"#B91C1C":o.status==="WARN"?"#B45309":"#94A3B8",d=Math.round((i.x+f.x)/2),h=Math.round((i.y+f.y)/2)-6;return`
        <path d="M ${i.x+68} ${i.y} C ${d} ${i.y}, ${d} ${f.y}, ${f.x-68} ${f.y}" fill="none" stroke="${p}" stroke-width="1.5" />
        <text x="${d}" y="${h}" text-anchor="middle" font-size="10" fill="#64748B" font-family="IBM Plex Mono, monospace">${c(o.label)}</text>
      `}).join(""),l=t.nodes.map(o=>{let i=xe(o.status),f=n.selectedNodeId===o.id,p=f?2.5:1.5,d=o.label.length>20?`${o.label.slice(0,18)}..`:o.label;return`
        <g class="graph-node-btn" data-node-id="${c(o.id)}" role="button" tabindex="0" style="cursor:pointer;">
          <rect x="${o.x-68}" y="${o.y-24}" width="136" height="48" rx="8" fill="${i.fill}" stroke="${f?"#0052CC":i.stroke}" stroke-width="${p}" />
          <text x="${o.x}" y="${o.y-3}" text-anchor="middle" font-size="12" font-weight="600" fill="${i.text}" font-family="IBM Plex Sans, sans-serif">${c(d)}</text>
          <text x="${o.x}" y="${o.y+13}" text-anchor="middle" font-size="10" fill="#475569" font-family="IBM Plex Mono, monospace">${c(o.kind)}${o.tier?` \xB7 ${o.tier}`:""}</text>
        </g>
      `}).join("");return`
    <svg class="graph-svg" viewBox="0 0 940 300" role="img" aria-label="Teamwork Graph canary blast radius">
      <rect x="0" y="0" width="940" height="300" fill="#F7F8FA" />
      ${s}
      ${l}
    </svg>
  `}function Ce(a,e){let t=n.whatIfResult?n.whatIfResult.after:e,r=n.whatIfInput.migrationStrategy??a.schemaMigration.strategy,s=n.whatIfInput.backwardDryRunPassed??a.schemaMigration.backwardDryRunExitCode===0,l=n.whatIfInput.canaryStagePercent??a.canary.stagePercent,o=n.whatIfInput.p99LatencyDeltaMs??e.p99DeltaMs,i=n.whatIfInput.outsideFreezeWindow??!a.freezePolicy.inFreezeWindow,f=!!n.whatIfInput.addIndependentQuorumSignoff,p=t.gates.map(d=>{let h=Math.round(d.score/d.weight*100),w=d.id==="SCHEMA_MIGRATION_LOCK"?"database":d.id==="CANARY_BLAST_RADIUS"?"activity":d.id==="FREEZE_QUORUM_GUARD"?"clock":"lock",R=d.id==="SCHEMA_MIGRATION_LOCK"?`<pre class="code-block">${c(n.whatIfResult&&n.whatIfInput.migrationStrategy==="ZERO_DOWNTIME_EXPAND_CONTRACT"?"ALTER TABLE checkout_orders ADD COLUMN payment_token_v2 VARCHAR(128) NULL; -- expand-contract":a.schemaMigration.ddlPreview)}</pre>`:d.id==="CANARY_BLAST_RADIUS"?`<div class="mono" style="color:var(--ink-secondary)">Flag ${c(a.canary.flagKey)} \xB7 Baseline ${a.canary.baselineP99Ms}ms -> Canary +${t.p99DeltaMs}ms \xB7 Burn ${a.canary.errorBudgetBurnPctPerHr}%/hr</div>`:d.id==="FREEZE_QUORUM_GUARD"?`<div class="mono" style="color:var(--ink-secondary)">Window: ${c(a.freezePolicy.activeFreezeWindow??"Clear UTC window")} \xB7 Approvers: ${t.independentApproverCount}/2</div>`:`<div class="mono" style="color:var(--ink-secondary)">Rollback SHA ${c(a.previousGoodSha)} \xB7 Kill switch ${a.canary.instantKillSwitchVerified?"verified":"unverified"}</div>`;return`
        <div class="gate-card">
          <div class="gate-top">
            <span class="gate-name">${E(w)} ${c(d.title)}</span>
            <span class="pill ${V(d.status)} tabular">${d.status} ${d.score}/${d.weight}</span>
          </div>
          <div class="gate-score-bar">
            <div class="gate-score-fill ${we(d.status)}" style="width:${h}%"></div>
          </div>
          <div style="font-size:13px;font-weight:500;color:var(--ink-primary)">${c(d.summary)}</div>
          ${R}
          <ul class="findings-list">
            ${d.findings.map(m=>`<li>${c(m)}</li>`).join("")}
          </ul>
          <div class="remediation-note">${c(d.remediation)}</div>
        </div>
      `}).join("");return`
    <div class="workspace-grid">
      <div class="panel-stack">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">4 Hard Release Train Gates</h2>
              <p class="card-subtitle">${n.whatIfResult?"Showing simulated What-If gate evaluation (storage unchanged)":"Deterministic live evaluation across schema lock, canary blast, freeze quorum, and rollback receipt"}</p>
            </div>
            <span class="pill ${te(t.verdict)}">${c(fe(t.verdict))}</span>
          </div>
          <div class="gates-grid">${p}</div>
        </div>
      </div>

      <div class="panel-stack">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">What-If Gate Evaluator</h2>
              <p class="card-subtitle">Test migration contract, canary throttle, UTC slot, and quorum before deploying</p>
            </div>
            <button type="button" class="btn" id="btn-reset-whatif">${E("rotate")} Reset</button>
          </div>

          <div class="sim-compare-strip">
            <div class="sim-metric">
              <span class="sim-metric-label">Readiness</span>
              <span class="sim-metric-val tabular">${e.readinessScore} -> ${t.readinessScore}</span>
            </div>
            <div class="sim-metric">
              <span class="sim-metric-label">Blast radius</span>
              <span class="sim-metric-val tabular">${e.blastRadiusScore} -> ${t.blastRadiusScore}</span>
            </div>
            <div class="sim-metric">
              <span class="sim-metric-label">Recommended MCP</span>
              <span class="sim-metric-val mono" style="font-size:13px">${c(t.recommendedControl)}</span>
            </div>
          </div>

          <div class="form-grid" style="margin-top:14px">
            <div class="field-group">
              <label class="field-label" for="sim-strategy">Schema migration strategy</label>
              <select class="select-field" id="sim-strategy">
                <option value="DROP_COLUMN" ${r==="DROP_COLUMN"?"selected":""}>DROP_COLUMN (destructive)</option>
                <option value="LOCK_TABLE_ALTER" ${r==="LOCK_TABLE_ALTER"?"selected":""}>LOCK_TABLE_ALTER (blocking)</option>
                <option value="ADDITIVE_ONLY" ${r==="ADDITIVE_ONLY"?"selected":""}>ADDITIVE_ONLY</option>
                <option value="ZERO_DOWNTIME_EXPAND_CONTRACT" ${r==="ZERO_DOWNTIME_EXPAND_CONTRACT"?"selected":""}>ZERO_DOWNTIME_EXPAND_CONTRACT</option>
              </select>
            </div>

            <label class="toggle-row">
              <span style="font-size:13px;font-weight:500">Backward rollback dry-run exits 0</span>
              <input type="checkbox" id="sim-backward" ${s?"checked":""} />
            </label>

            <div class="field-group">
              <label class="field-label" for="sim-canary-pct">
                <span>Progressive canary ring</span>
                <span class="mono tabular">${l}%</span>
              </label>
              <input class="range-input" type="range" id="sim-canary-pct" min="5" max="100" step="5" value="${l}" />
            </div>

            <div class="field-group">
              <label class="field-label" for="sim-p99">
                <span>Canary p99 latency delta</span>
                <span class="mono tabular">+${o} ms</span>
              </label>
              <input class="range-input" type="range" id="sim-p99" min="0" max="80" step="2" value="${Math.round(o)}" />
            </div>

            <label class="toggle-row">
              <span style="font-size:13px;font-weight:500">Shift slot outside UTC freeze window</span>
              <input type="checkbox" id="sim-freeze" ${i?"checked":""} />
            </label>

            <label class="toggle-row">
              <span style="font-size:13px;font-weight:500">Add independent Release Captain + On-Call quorum</span>
              <input type="checkbox" id="sim-quorum" ${f?"checked":""} />
            </label>

            <div class="btn-row" style="margin-top:4px">
              <button type="button" class="btn btn-primary" id="btn-apply-safe-remediation">
                ${E("check")} Apply expand-contract safe remediation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `}function Ee(a,e){let t=M(a,e,n.blastDepth),r=t.nodes.find(s=>s.id===n.selectedNodeId)??t.nodes.find(s=>s.kind==="service")??t.nodes[0];return`
    <div class="panel-stack" style="margin-top:16px">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Teamwork Graph Canary Blast-Radius Topology</h2>
            <p class="card-subtitle">Root ${c(a.serviceGraphNodeId)} \xB7 ${t.tier0ImpactCount} Tier-0 dependent(s) \xB7 ${t.affectedTeams.length} consumer team(s)</p>
          </div>
          <div class="btn-row">
            <button type="button" class="btn ${n.blastDepth===1?"btn-primary":""}" id="btn-depth-1">Depth 1</button>
            <button type="button" class="btn ${n.blastDepth===2?"btn-primary":""}" id="btn-depth-2">Depth 2 (with teams)</button>
          </div>
        </div>
        <div class="graph-wrap">${Ue(a,e)}</div>
      </div>

      <div class="two-col-equal" style="margin-top:0">
        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Downstream Service Fan-Out</h3>
              <p class="card-subtitle">Coupling mode and RPM share pulled from Teamwork Graph edges</p>
            </div>
            <span class="pill pill-accent tabular">Blast ${e.blastRadiusScore}/100</span>
          </div>
          <div class="table-wrap">
          <table class="dependents-table">
            <thead>
              <tr>
                <th>Service</th>
                <th>Team</th>
                <th>Tier</th>
                <th>Coupling</th>
                <th style="text-align:right">RPM share</th>
              </tr>
            </thead>
            <tbody>
              ${a.downstreamDependents.map(s=>`
                  <tr>
                    <td><span style="font-weight:500">${c(s.serviceName)}</span><br><span class="mono" style="color:var(--ink-muted)">${c(s.graphNodeId)}</span></td>
                    <td>${c(s.teamName)}</td>
                    <td><span class="pill pill-neutral mono">${c(s.tier)}</span></td>
                    <td class="mono">${c(s.coupling)}</td>
                    <td class="mono tabular" style="text-align:right">${s.rpmSharePct}%</td>
                  </tr>
                `).join("")}
            </tbody>
          </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h3 class="card-title">Selected Graph Node Inspector</h3>
              <p class="card-subtitle">Click any node in the SVG topology to inspect URN and status</p>
            </div>
            <span class="pill ${V(r.status)}">${r.status}</span>
          </div>
          <div class="form-grid">
            <div>
              <div class="kpi-label">Node label</div>
              <div style="font-size:15px;font-weight:600">${c(r.label)}</div>
            </div>
            <div>
              <div class="kpi-label">Teamwork Graph URN / ID</div>
              <div class="mono">${c(r.id)}</div>
            </div>
            <div>
              <div class="kpi-label">Node telemetry</div>
              <div style="font-size:13px;color:var(--ink-secondary)">${c(r.meta)}</div>
            </div>
            <div>
              <div class="kpi-label">Confluence links</div>
              <div class="mono" style="color:var(--ink-secondary)">${c(a.confluenceAdrPageId)} \xB7 ${c(a.confluenceRunbookPageId)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `}function ke(a,e,t){let r=n.tamperDrillActive&&n.tamperedLedger?n.tamperedLedger:t,s=I(r),l=[a.releaseCaptain,a.onCallOwner,a.author];return`
    <div class="two-col-equal">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Rovo Agent &amp; MCP Tool Dispatcher</h2>
            <p class="card-subtitle">Simulate Forge Rovo MCP tool calls with 5-step grounded reasoning traces</p>
          </div>
          <span class="pill pill-accent mono">rovo:mcp</span>
        </div>

        <div class="form-grid">
          <div class="btn-row">
            <button type="button" class="btn" data-rovo-preset="evaluate">Evaluate train gates</button>
            <button type="button" class="btn" data-rovo-preset="whatif">Simulate expand-contract</button>
            <button type="button" class="btn" data-rovo-preset="blast">Inspect Teamwork Graph blast</button>
          </div>

          <div class="field-group">
            <label class="field-label" for="mcp-tool-select">MCP action module</label>
            <select class="select-field" id="mcp-tool-select">
              <option value="evaluate-release-train" ${n.mcpTool==="evaluate-release-train"?"selected":""}>evaluate-release-train</option>
              <option value="simulate-release-whatif" ${n.mcpTool==="simulate-release-whatif"?"selected":""}>simulate-release-whatif</option>
              <option value="inspect-blast-radius" ${n.mcpTool==="inspect-blast-radius"?"selected":""}>inspect-blast-radius</option>
              <option value="dispatch-release-control" ${n.mcpTool==="dispatch-release-control"?"selected":""}>dispatch-release-control</option>
            </select>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-run-mcp">
              ${E("terminal")} Execute Rovo MCP tool
            </button>
          </div>

          ${n.mcpResult?`
            <div class="alert-banner ${n.mcpResult.ok?"alert-pass":"alert-fail"}">
              ${c(n.mcpResult.summary)}
            </div>
            <div>
              <div class="kpi-label" style="margin-bottom:6px">5-step grounded reasoning trace</div>
              <ol class="trace-list">
                ${n.mcpResult.reasoningTrace.map(o=>`<li>${c(o)}</li>`).join("")}
              </ol>
            </div>
            <div>
              <div class="kpi-label" style="margin-bottom:4px">Citations</div>
              <div class="mono" style="color:var(--ink-secondary)">
                Jira: ${c(n.mcpResult.citations.jiraKeys.join(", "))}<br>
                Confluence: ${c(n.mcpResult.citations.confluenceIds.join(", "))}<br>
                Graph: ${c(n.mcpResult.citations.teamworkGraphNodes.join(", "))}
              </div>
            </div>
          `:'<div class="remediation-note">Run any Rovo MCP tool above to inspect live deterministic output and graph citations.</div>'}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Deterministic Rollback Receipt Ledger</h2>
            <p class="card-subtitle">FIPS 180-4 SHA-256 hash-chained receipts with separation-of-duties guard</p>
          </div>
          <span class="pill ${s.valid?"badge-pass":"badge-fail"}">${s.valid?"Chain intact":`Tamper at #${s.brokenAtSeq}`}</span>
        </div>

        <div class="form-grid">
          <div class="field-group">
            <label class="field-label" for="control-action-select">MCP control command</label>
            <select class="select-field" id="control-action-select">
              <option value="hold_migration" ${n.controlAction==="hold_migration"?"selected":""}>hold_migration</option>
              <option value="approve_canary" ${n.controlAction==="approve_canary"?"selected":""}>approve_canary</option>
              <option value="generate_postrelease_check" ${n.controlAction==="generate_postrelease_check"?"selected":""}>generate_postrelease_check</option>
            </select>
          </div>

          <div class="field-group">
            <label class="field-label" for="actor-select">Operator (author blocked on approve_canary)</label>
            <select class="select-field" id="actor-select">
              ${l.map(o=>`<option value="${c(o.accountId)}" ${n.actorId===o.accountId?"selected":""}>${c(o.displayName)} \u2014 ${c(o.role)}</option>`).join("")}
            </select>
          </div>

          <div class="field-group">
            <label class="field-label" for="control-rationale">Control rationale</label>
            <textarea class="textarea-field" id="control-rationale">${c(n.rationale)}</textarea>
          </div>

          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-submit-control">${E("lock")} Record SHA-256 receipt</button>
            <button type="button" class="btn ${n.tamperDrillActive?"btn-danger":""}" id="btn-tamper-drill">
              ${E("alert")} ${n.tamperDrillActive?"Restore valid chain":"Tamper detection drill"}
            </button>
          </div>

          ${n.controlFeedback?`<div class="alert-banner ${n.controlFeedback.ok?"alert-pass":"alert-fail"}">${c(n.controlFeedback.text)}</div>`:""}

          <div class="panel-stack" style="gap:8px">
            ${r.length===0?`<div class="remediation-note">No receipts recorded yet for ${c(a.trainId)} (${c(e.verdict)}).</div>`:r.map(o=>`
                  <div class="receipt-item">
                    <div class="receipt-head">
                      <span class="mono" style="font-weight:600">#${o.seq} \xB7 ${c(o.controlAction)}</span>
                      <span class="pill ${te(o.verdict)}">${c(o.verdict)}</span>
                    </div>
                    <div style="font-size:12px;color:var(--ink-secondary)">${c(o.rationale)}</div>
                    <div class="mono" style="font-size:11px;color:var(--ink-muted)">
                      Operator: ${c(o.actorName)} \xB7 Target SHA ${c(o.rollbackTargetSha)} \xB7 Hash ${c(o.hash.slice(0,18))}...
                    </div>
                  </div>
                `).join("")}
          </div>

          <div class="btn-row" style="border-top:1px solid var(--border);padding-top:12px">
            <button type="button" class="btn" id="btn-export-md">${E("file")} Export Markdown brief</button>
            <button type="button" class="btn" id="btn-export-adf">${E("file")} Export Jira ADF v1 JSON</button>
          </div>

          ${n.exportFormat?`<pre class="code-block" style="max-height:180px">${c(n.exportText)}</pre>`:""}
        </div>
      </div>
    </div>
  `}function U(){let a=document.getElementById("app");if(!a||!n.workspace)return;let{train:e,evaluation:t,ledger:r}=Ae(),s=n.whatIfResult?n.whatIfResult.after:t,l=s.verdict==="BLOCKED_HOLD_MIGRATION"?"blocked":s.verdict==="CANARY_HOLD_REVIEW"?"warn":"";a.innerHTML=`
    <div class="app-shell">
      <header class="topbar">
        <div class="brand-group">
          <div class="brand-mark">${E("shield")}</div>
          <div>
            <div class="brand-title-row">
              <h1 class="brand-title">ReleaseGate Rovo</h1>
              <span class="pill pill-neutral"><span class="live-dot ${l}"></span> ${n.workspace.mode==="forge-live"?"Forge Live":"Standalone Sandbox"}</span>
              <span class="pill pill-accent mono">${c(e.jiraIssueKey)}</span>
            </div>
            <p class="brand-subtitle">Monorepo release train gate, zero-downtime schema lock, and Teamwork Graph canary blast control</p>
          </div>
        </div>
        <div class="header-controls">
          <select class="train-select" id="train-selector" aria-label="Select release train">
            ${n.workspace.trains.map(o=>`<option value="${c(o.trainId)}" ${o.trainId===e.trainId?"selected":""}>${c(o.trainId)} \xB7 ${c(o.jiraIssueKey)} (${c(o.serviceId)})</option>`).join("")}
          </select>
        </div>
      </header>

      <section class="kpi-strip" aria-label="Release train telemetry">
        <div class="kpi-card">
          <span class="kpi-label">Readiness score</span>
          <div class="kpi-value-row">
            <span class="kpi-value tabular">${s.readinessScore}/100</span>
            <span class="pill ${te(s.verdict)}">${c(fe(s.verdict))}</span>
          </div>
          <span class="kpi-meta">${s.gates.filter(o=>o.status==="PASS").length}/4 hard gates passing</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Canary blast radius</span>
          <div class="kpi-value-row">
            <span class="kpi-value tabular">${s.blastRadiusScore}/100</span>
            <span class="pill pill-neutral mono tabular">${e.canary.stagePercent}% ring</span>
          </div>
          <span class="kpi-meta">+${s.p99DeltaMs}ms p99 \xB7 ${e.downstreamDependents.length} downstream services</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Schema migration lock</span>
          <div class="kpi-value-row">
            <span class="kpi-value mono" style="font-size:15px">${c(s.gates[0].status==="PASS"?"EXPAND_CONTRACT":e.schemaMigration.strategy)}</span>
            <span class="pill ${V(s.gates[0].status)}">Exit ${e.schemaMigration.backwardDryRunExitCode}</span>
          </div>
          <span class="kpi-meta">${c(e.schemaMigration.migrationId)}</span>
        </div>

        <div class="kpi-card">
          <span class="kpi-label">Freeze &amp; quorum guard</span>
          <div class="kpi-value-row">
            <span class="kpi-value tabular">${s.independentApproverCount}/2</span>
            <span class="pill ${V(s.gates[2].status)}">${s.gates[2].status}</span>
          </div>
          <span class="kpi-meta">${e.freezePolicy.inFreezeWindow?"Inside UTC freeze window":"Outside UTC freeze window"}</span>
        </div>
      </section>

      <section class="train-context-bar">
        <div class="train-context-main">
          <div class="train-context-title">${c(e.title)}</div>
          <div class="train-context-sub">
            <span class="mono">${c(e.repoName)}@${c(e.commitSha)}</span>
            <span>\xB7</span>
            <span>Author: ${c(e.author.displayName)}</span>
            <span>\xB7</span>
            <span>Captain: ${c(e.releaseCaptain.displayName)}</span>
            <span>\xB7</span>
            <span class="mono">${c(e.serviceGraphNodeId)}</span>
          </div>
        </div>
        <span class="pill pill-neutral mono">Recommended MCP: ${c(s.recommendedControl)}</span>
      </section>

      <nav class="tabs-bar" aria-label="Control room sections">
        <button type="button" class="tab-btn ${n.activeTab==="gates"?"active":""}" data-tab="gates">
          ${E("database")} Gates &amp; What-If Simulator
        </button>
        <button type="button" class="tab-btn ${n.activeTab==="blast"?"active":""}" data-tab="blast">
          ${E("network")} Teamwork Graph Blast
        </button>
        <button type="button" class="tab-btn ${n.activeTab==="rovo"?"active":""}" data-tab="rovo">
          ${E("terminal")} Rovo MCP &amp; Rollback Ledger
        </button>
      </nav>

      <main>
        ${n.activeTab==="gates"?Ce(e,t):n.activeTab==="blast"?Ee(e,t):ke(e,t,r)}
      </main>
    </div>
  `,Se(e)}async function _(a){n.whatIfResult=await de(a.trainId,n.whatIfInput),U()}function Se(a){document.getElementById("train-selector")?.addEventListener("change",async e=>{let t=e.target;n.selectedTrainId=t.value,n.whatIfInput={},n.whatIfResult=null,n.selectedNodeId=null,n.mcpResult=null,n.controlFeedback=null,n.tamperDrillActive=!1,n.tamperedLedger=null,n.exportFormat=null,n.workspace=await H(n.selectedTrainId),U()}),document.querySelectorAll("[data-tab]").forEach(e=>{e.addEventListener("click",()=>{n.activeTab=e.dataset.tab??"gates",U()})}),document.getElementById("sim-strategy")?.addEventListener("change",async e=>{n.whatIfInput.migrationStrategy=e.target.value,await _(a)}),document.getElementById("sim-backward")?.addEventListener("change",async e=>{n.whatIfInput.backwardDryRunPassed=e.target.checked,await _(a)}),document.getElementById("sim-canary-pct")?.addEventListener("change",async e=>{n.whatIfInput.canaryStagePercent=Number(e.target.value),await _(a)}),document.getElementById("sim-p99")?.addEventListener("change",async e=>{n.whatIfInput.p99LatencyDeltaMs=Number(e.target.value),await _(a)}),document.getElementById("sim-freeze")?.addEventListener("change",async e=>{n.whatIfInput.outsideFreezeWindow=e.target.checked,await _(a)}),document.getElementById("sim-quorum")?.addEventListener("change",async e=>{n.whatIfInput.addIndependentQuorumSignoff=e.target.checked,await _(a)}),document.getElementById("btn-apply-safe-remediation")?.addEventListener("click",async()=>{n.whatIfInput={migrationStrategy:"ZERO_DOWNTIME_EXPAND_CONTRACT",backwardDryRunPassed:!0,canaryStagePercent:5,p99LatencyDeltaMs:8,errorBudgetBurnPctPerHr:1,outsideFreezeWindow:!0,addIndependentQuorumSignoff:!0},await _(a)}),document.getElementById("btn-reset-whatif")?.addEventListener("click",()=>{n.whatIfInput={},n.whatIfResult=null,U()}),document.getElementById("btn-depth-1")?.addEventListener("click",()=>{n.blastDepth=1,U()}),document.getElementById("btn-depth-2")?.addEventListener("click",()=>{n.blastDepth=2,U()}),document.querySelectorAll("[data-node-id]").forEach(e=>{e.addEventListener("click",()=>{n.selectedNodeId=e.dataset.nodeId??null,U()})}),document.getElementById("mcp-tool-select")?.addEventListener("change",e=>{n.mcpTool=e.target.value}),document.querySelectorAll("[data-rovo-preset]").forEach(e=>{e.addEventListener("click",async()=>{let t=e.dataset.rovoPreset;t==="evaluate"?(n.mcpTool="evaluate-release-train",n.mcpResult=await W("evaluate-release-train",{trainOrIssueKey:a.trainId})):t==="whatif"?(n.mcpTool="simulate-release-whatif",n.mcpResult=await W("simulate-release-whatif",{trainOrIssueKey:a.trainId,migrationStrategy:"ZERO_DOWNTIME_EXPAND_CONTRACT",backwardDryRunPassed:!0,canaryStagePercent:5,p99LatencyDeltaMs:8,errorBudgetBurnPctPerHr:1,outsideFreezeWindow:!0,addIndependentQuorumSignoff:!0})):(n.mcpTool="inspect-blast-radius",n.mcpResult=await W("inspect-blast-radius",{trainOrIssueKey:a.trainId,maxDepth:2})),U()})}),document.getElementById("btn-run-mcp")?.addEventListener("click",async()=>{let e={trainOrIssueKey:a.trainId};if(n.mcpTool==="simulate-release-whatif")Object.assign(e,{migrationStrategy:"ZERO_DOWNTIME_EXPAND_CONTRACT",backwardDryRunPassed:!0,canaryStagePercent:5,outsideFreezeWindow:!0,addIndependentQuorumSignoff:!0});else if(n.mcpTool==="inspect-blast-radius")e.maxDepth=n.blastDepth;else if(n.mcpTool==="dispatch-release-control"){let t=[a.releaseCaptain,a.onCallOwner,a.author].find(r=>r.accountId===n.actorId)??a.releaseCaptain;Object.assign(e,{controlAction:n.controlAction,actorId:t.accountId,actorName:t.displayName,actorRole:t.role,rationale:n.rationale})}n.mcpResult=await W(n.mcpTool,e),n.workspace=await H(n.selectedTrainId),U()}),document.getElementById("control-action-select")?.addEventListener("change",e=>{n.controlAction=e.target.value}),document.getElementById("actor-select")?.addEventListener("change",e=>{n.actorId=e.target.value}),document.getElementById("control-rationale")?.addEventListener("input",e=>{n.rationale=e.target.value}),document.getElementById("btn-submit-control")?.addEventListener("click",async()=>{let e=[a.releaseCaptain,a.onCallOwner,a.author].find(r=>r.accountId===n.actorId)??a.releaseCaptain,t=await pe({trainOrIssueKey:a.trainId,controlAction:n.controlAction,actorId:e.accountId,actorName:e.displayName,actorRole:e.role,rationale:n.rationale,postJiraComment:n.postJiraComment});n.controlFeedback=t.ok?{ok:!0,text:`Sealed SHA-256 receipt #${t.ledger.length} (${t.verification.latestHash.slice(0,14)}...).`}:{ok:!1,text:t.error??"Failed to record receipt."},n.tamperDrillActive=!1,n.tamperedLedger=null,n.workspace=await H(n.selectedTrainId),U()}),document.getElementById("btn-tamper-drill")?.addEventListener("click",()=>{if(n.tamperDrillActive)n.tamperDrillActive=!1,n.tamperedLedger=null;else{let e=n.workspace?.receipts[a.trainId]??[];n.tamperedLedger=ne(e),n.tamperDrillActive=!0}U()}),document.getElementById("btn-export-md")?.addEventListener("click",async()=>{let e=await ae(a.trainId);n.exportFormat="markdown",n.exportText=e.markdown,U()}),document.getElementById("btn-export-adf")?.addEventListener("click",async()=>{let e=await ae(a.trainId);n.exportFormat="adf",n.exportText=JSON.stringify(e.adf,null,2),U()})}async function $e(){n.workspace=await H(n.selectedTrainId),U()}$e();
