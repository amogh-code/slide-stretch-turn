# Slide, Stretch, Turn

Play your way from 2 + 3 to a proof mathematicians hunted for almost 300 years, in one afternoon.

**Open it: https://amogh-code.github.io/slide-stretch-turn/** · [Product](https://amogh-code.github.io/slide-stretch-turn/product.html) · [About](https://amogh-code.github.io/slide-stretch-turn/about.html) · [How it's made](https://amogh-code.github.io/slide-stretch-turn/made.html)

![The page of formulas, every line lit](src/shots/page.png)

The maths here grows from three moves: slide (adding), stretch (multiplying) and turn (the number i). There are 25 stops and 105 things to do. Nothing is locked, scored or timed, and **Show me** plays any move for you.

| Stops | What you do |
| --- | --- |
| 1–4 | Slide, stretch, undo, fold paper to the Moon |
| 5–8 | Turn numbers, draw the Mandelbrot set, hear a circle |
| 9–12 | Race Bolt, add up area, grow sideways into e<sup>iπ</sup> = −1 |
| 13–17 | Draw with circles, predict hares, break a weather forecast, train a neural network on real handwriting |
| 18–22 | Lock a message with RSA, fill an endless hotel, bend light round a black hole, leak an electron through a wall |
| 23–25 | Build the primes from waves, meet the 17 wallpapers, prove there is no formula for x⁵ |

## Run it

```
npm install
npm run build      # writes docs/
npm run serve
npm test           # the maths, against known values
npm run test:browser   # needs Playwright and Chrome
node test/fps.mjs phone # counts frames in every scene
```

## What the tests check

- 78,498 primes below 1,000,000, the first zeros of the zeta function, and Riemann's formula landing on the staircase
- Light bending by a black hole: 98.51° when aimed three radii off centre, 49.20° at four, and 4GM/c²b far away
- Hydrogen's four visible lines within 0.06 nm of the measured values
- Tunnelling against the textbook formula, within 2 points
- All 17 wallpaper groups close up, and shuffles of five never die out (120, 60, 60, 60)
- Roots nested one to four deep come home while three of the five answers don't
- A failed load and a broken scene both offer a way back, and no button is ever a dead end
- Home, Product, About and How it's made work by mouse, finger and keyboard on six screen sizes. Start is always in sight, nothing runs off the side, and every button is big enough for a thumb
- Every step can be finished, on 1440×900 and 390×844, with and without reduced motion, and real mouse drags and touches work on four screen sizes

## What nobody has tested

Whether it teaches. It hasn't been tried with a class, compared with a textbook, or timed. It also hasn't been run on a real phone, in Safari or Firefox, or with a screen reader. The site says so on its [About](https://amogh-code.github.io/slide-stretch-turn/about.html#limits) page.

## Files

| Folder | What's there |
| --- | --- |
| `src/site/` | Home, Product, About and How it's made. One script each |
| `tools/pictures.mjs` | Takes the real screenshots those pages use |
| `src/play.html`, `src/app.js` | The journey |
| `src/stops/` | One file per stop, or per pair of stops |
| `src/stage.js` | The canvas, springs, white handles and the Show me hand |
| `src/page.js` | The 25 formulas |
| `src/roots.js`, `src/zeta.js`, `src/groups.js`, `src/rsa.js` | The maths engines |
| `test/` | Maths, the four pages, failures, full walkthrough, real pointers, frame counts |

## Credits

Code: MIT, Amogh Sai Krishnan. Typeface: Routed Gothic by Darren Embry, SIL Open Font License. Formulas: KaTeX, MIT. Both licences are in `licences/`. Digits: Alpaydin and Kaynak, UCI Machine Learning Repository, CC BY 4.0, repacked to 4 bits. Earthrise: NASA, Bill Anders, 1968.
