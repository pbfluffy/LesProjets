# Pumba's Office — `/studio/`

The friends of "Montreal French with Pumba" at work in Pumba's Montreal apartment. Live at pumbafluffycorgi.com/studio/.

From top to bottom: day/night and language switches, the room (with Pause, music and the clock), the team, the latest Montreal French
changes, and a link to the YouTube playlist.

```
studio/
  index.html    page
  office.css    styles (day = warm paper, night = navy)
  office.js     team, tasks, room, poses, latest changes, music (made with Web Audio, no files)
  assets/room/  the apartment: christmas, winter, summer, autumn, night-summer, night-winter
  assets/crew/  corgi (Pumba), bear (Boréal), gigi, castor, moose (Orignal), grizzly (Grizou), 9 poses each (sleep and sit are for break time)
```

Static, no build: `deploy.yml` copies the folder on every push to `main`. Music needs a tap to start (browser rule).
