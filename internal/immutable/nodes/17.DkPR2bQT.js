import{L as e,V as t,Z as n,_t as r,a as i,gt as a,it as o,ot as s,q as c,st as l,t as u,tt as d,vt as f,yt as p,z as m}from"../chunks/2gBRieiw.js";import"../chunks/BfzIs0Lv.js";import{t as h}from"../chunks/BqZc-Ljk.js";import{t as g}from"../chunks/BjY213eT.js";var _=t(`<article><h1> </h1> <small><!></small> <hr/> <p>I came across FRACTRAN in Matt Parker's video <a href="https://www.youtube.com/watch?v=zuaVFnj4SWY">FRACTRAN: 14 fractions that produce infinite primes</a>. It's a programming language John Conway invented in 1987, and it seemed very simple and fun,
		so I asked Claude Code to build a <a href="/utils/fractran">page</a> where I could run it.</p> <p>A program is a list of fractions and a starting number n. On each step you multiply n by the
		first fraction in the list that gives a whole number. If none of them does, the program stops.
		That's the whole language.</p> <p>The trick is to read n by its prime factors. Each prime is a register, and its exponent is the
		value stored in it, so 2<sup>3</sup> · 3<sup>5</sup> holds 3 in register 2 and 5 in register 3. Multiplying
		by a fraction subtracts from the registers in the denominator and adds to the ones in the numerator,
		and "is it a whole number?" is a check that those registers are big enough. The single fraction 3/2
		adds two numbers: it moves register 2 into register 3 one step at a time until 2 is empty. With that,
		FRACTRAN can compute anything an ordinary computer can.</p> <p>The video is about Conway's PRIMEGAME, 14 fractions that start from 2. Every time n lands on an
		exact power of 2, the exponent is a prime: 2<sup>2</sup> after 19 steps, then 2<sup>3</sup>, 2<sup>5</sup>, 2<sup>7</sup> and so on, every prime in order, never stopping.</p> <p>The page takes any fractions and any start value, including ones hundreds of digits long, and
		runs, steps through or resets the program. It shows n as its registers and highlights the
		fraction that was just used. Following PRIMEGAME, an exact power of an output prime counts as
		output. Read each output number as a character code and a program can print text. Here is one
		that prints "Itera", with start value 3:</p> <pre class="svelte-1f4ocf8"><code>2^73/3, 2^116/5, 2^101/7, 2^114/11, 2^97/13,
7/2^116, 13/2^114, 11/2^101, 1/2^97, 5/2^73</code></pre> <p>73 is the code for I, 116 for t, and so on. 3 becomes 2<sup>73</sup>, which prints I. Then 2<sup>73</sup> becomes 5, which becomes 2<sup>116</sup> and prints t. The odd primes mark which letter comes
		next, and 1/2<sup>97</sup> ends on 1, where no fraction fits. It takes 10 steps.</p> <p>That trick can't repeat a letter. A state like 2<sup>73</sup> holds nothing but the 73, so it always
		leads to the same next step, and a second I would send the program round in a loop. So the page also
		has a print flag: the output prime's register is printed every time the flag prime shows up in n,
		while the other registers keep track of where the program is. Written that way, "Itera" becomes 15
		fractions and a start value with 660 digits, with the whole message packed inside that one number.</p></article>`);function v(t,g){r(g,!1);let v=u(g,`data`,8);i();var y=_(),b=o(y),x=s(b,!0),S=l(b,2),C=o(S);h(C,{get iso(){return c(v()),n(()=>v().metadata.date)}}),p(S),f(18),p(y),d(()=>e(x,(c(v()),n(()=>v().metadata.title)))),m(t,y),a()}export{v as component,g as universal};