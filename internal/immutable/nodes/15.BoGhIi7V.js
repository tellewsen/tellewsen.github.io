import{I as e,P as t,lt as n}from"../chunks/BP8MqdoA.js";import"../chunks/Csm1J5to.js";import{t as r}from"../chunks/DbRptWM1.js";var i=e(`<p>A while back I read a KTH bachelor's thesis on solving Scandinavian Yatzy optimally with
	backward-induction dynamic programming, and wanted to try building one myself. That turned into a
	CPU solver and a Windows desktop app that gives live move recommendations while you play a real
	game.</p> <p>This week I compiled the same solver to WebAssembly, so there's now a <a href="/utils/yatzy">browser version</a> too. No install, runs entirely client-side. Solo mode only, since the desktop app's vs-Computer mode
	needs a win-probability table that's too big to ship to a page. You can also click any scorecard row
	to enter a score you already wrote down on paper, so it works fine jumping into a game that's already
	a few turns in.</p> <p>Built with Claude Code, same as the last redesign.</p>`,1);function a(e){var r=i();n(4),t(e,r)}export{a as component,r as universal};