<p align="center">
  <a href="https://kendi-booth.vercel.app"><img src="og.jpg" alt="Kendi Booth, with two glossy red cherries on one stem" width="720"></a>
</p>

<h1 align="center">Kendi Booth</h1>

<p align="center">
  A cherry-red photobooth in your browser.<br>
  Strike a pose, scoop some candy, take home a strip.
</p>

<p align="center">
  <a href="https://kendi-booth.vercel.app"><b>Open the booth</b></a>
</p>

| Pick a layout | Strike a pose | Decorate | Share or save |
|:---:|:---:|:---:|:---:|
| ![Home screen with the layout choices](docs/47-home.jpg) | ![Camera with filters and try-ons](docs/48-camera.jpg) | ![Editor with a finished strip](docs/49-editor.jpg) | ![Share window with Moving GIF and Still picture](docs/50-share.jpg) |

## What you can do

**Take your photos**
- Choose from 7 layouts: Classic 4, Tall 3, Mini 2, Grid 4, Grid 6, Big + 3 and Polaroid.
- Try 10 live filters, like Digicam 2005, Fisheye, Soft pastel and Old film, or keep it natural.
- Wear 7 face try-ons, each in **2D** or **3D**.
- Get pose prompts from 7 decks, including Barkada, Student life and Sweethearts.
- No camera? Use your own photos or try a sample.

**Make it yours**
- Pick from 12 frames, or any color you like, and 6 photo shapes.
- Drop candies on the strip, or add your own PNG drawing.
- Draw with a marker, glitter or neon pen.
- Put words on your photos, and change the title, date and logo at the bottom.
- Write or draw a secret note on the back.

**Share it**
- Save a moving GIF or a still picture.
- Get a 9:16 story or a 4×6 print sheet under **Other sizes**.
- Send a link that lets a friend flip the strip and read the back.

**Take it together**
- **Two places:** you take two shots, your friend takes two, and both of you get the whole strip.
- **Party mode:** fills the screen and clears itself for each new guest.

<table>
  <tr>
    <th>It moves</th>
    <th>2D try-ons</th>
    <th>New Year theme</th>
  </tr>
  <tr>
    <td align="center"><img src="docs/42-moving-strip.gif" alt="A photo strip with moving candies" width="150"></td>
    <td align="center"><img src="docs/43-try-ons-2d.jpg" alt="The seven 2D try-ons on drawn faces" width="430"></td>
    <td align="center"><img src="docs/51-new-year.jpg" alt="The home screen in midnight and gold" width="210"></td>
  </tr>
</table>

## Your photos

Photos stay in your browser unless you make a link. Friend links are deleted after 24 hours and shared strips after 7 days, or sooner if you tap delete.

The site counts visits and taps, like which layout was used, with a random number in place of a name. It never records photos, names, notes or IP addresses, and it skips browsers that send a Global Privacy Control signal.

## For developers

It is plain HTML, CSS and JavaScript with no build step. To run it on your computer:

```sh
git clone https://github.com/SaneRoad-riri/kendi-booth.git
cd kendi-booth
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Merging to `main` puts changes live on Vercel.

| File | What it holds |
|---|---|
| `index.html` | The whole site. Look for the `LAYOUTS`, `SHAPES`, `CANDY`, `DECKS`, `FRAMES`, `FILTERS`, `PROPS2` and `PROPS3` lists to change things. |
| `art.js` | The 3D artwork. Swap any picture for your own PNG or WebP data URI. |
| `admin.html`, `admin.js` | The private numbers page at `/admin`. |
| `vercel.json` | The safety rules browsers follow on this site. A new outside service must be added to its `Content-Security-Policy`, or the browser blocks it. |
| `stats.js` | The anonymous counter, and the address of its database. |
| `supabase/analytics.sql` | The tables and functions behind both. Safe to run again. |
| `vendor/` | The libraries listed under Credits, and the face worker. |
| `docs/` | Screenshots. |

**Links between friends** use Supabase: the table `kendi_rooms`, the private bucket `kendi-halves`, the edge function `kendi-booth` and the hourly cleanup job `kendi-booth-sweep`, all in the `study-buddies` project. The visit counts live there too, in the private schema `kendi_stats`. The key in `index.html` is the public anon key, which is meant to be visible. The table and bucket are closed to it, and only the edge function can read them.

## Credits

[face-api](https://github.com/vladmandic/face-api) (MIT), tfjs-backend-wasm (Apache 2.0), [gifenc](https://github.com/mattdesl/gifenc) (MIT) and qrcode-generator (MIT).
