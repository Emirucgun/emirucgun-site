/* ==========================================================================
   media.js — fills the "AI Images" gallery and the "Playlist" page.

   You never need to edit this file to add pictures or videos:

   AI images:  put pictures in the folder img/ai-resimler/ and name them 1.jpg, 2.jpg, 3.jpg …
               (.png, .webp and .jpeg work too). The page shows 1, then 2, then 3 … and stops at
               the first number that is missing. So don't skip a number.

   Playlist:   put one YouTube link per line in playlist/videolar.txt.
               After the link you can add " | " and a title:
                   https://www.youtube.com/watch?v=dQw4w9WgXcQ | Rick Astley – Never Gonna Give You Up
               Lines that start with # are notes for you and are ignored.

   This file only runs on the pages that have a gallery or a playlist box.
   ========================================================================== */

(function () {
  const isTurkish = document.documentElement.lang.startsWith('tr');

  function t(turkish, english) {
    return isTurkish ? turkish : english;
  }

  // Show the "nothing here yet" note under a box.
  function showEmptyNote(box) {
    const note = box.parentElement.querySelector('.empty');
    if (note) note.hidden = false;
  }

  /* ==========================================================================
     AI images gallery
     ========================================================================== */

  const IMAGE_TYPES = ['jpg', 'png', 'webp', 'jpeg'];
  const MOST_IMAGES = 500;   // a safety limit

  // Try to load one picture. Resolves with the address that worked, or null if none did.
  function findImage(folder, number) {
    return new Promise((resolve) => {
      let typeIndex = 0;
      const probe = new Image();

      probe.onload = () => resolve(probe.src);
      probe.onerror = () => {
        typeIndex++;
        if (typeIndex < IMAGE_TYPES.length) {
          probe.src = `${folder}${number}.${IMAGE_TYPES[typeIndex]}`;   // try the next file type
        } else {
          resolve(null);                                                 // no file with this number
        }
      };

      probe.src = `${folder}${number}.${IMAGE_TYPES[0]}`;
    });
  }

  async function fillGallery(box) {
    const folder = box.dataset.gallery;   // for example "/img/ai-resimler/"
    let shown = 0;

    for (let number = 1; number <= MOST_IMAGES; number++) {
      const address = await findImage(folder, number);
      if (!address) break;               // the first missing number ends the gallery

      // Each picture is a link to the full-size file.
      const link = document.createElement('a');
      link.href = address;
      link.target = '_blank';
      link.rel = 'noopener';

      const picture = document.createElement('img');
      picture.src = address;
      picture.alt = t(`AI resmi ${number}`, `AI image ${number}`);
      picture.loading = 'lazy';

      link.appendChild(picture);
      box.appendChild(link);
      shown++;
    }

    if (shown === 0) showEmptyNote(box);
  }

  /* ==========================================================================
     Playlist (YouTube videos)
     ========================================================================== */

  /* Finds the video id (the 11 characters like dQw4w9WgXcQ) in any kind of YouTube link:
       https://www.youtube.com/watch?v=ID
       https://youtu.be/ID
       https://www.youtube.com/shorts/ID   /live/ID   /embed/ID
     Returns null if the line isn't a YouTube link. */
  function youtubeId(link) {
    const match = link.match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/live\/|\/embed\/)([\w-]{11})/);
    return match ? match[1] : null;
  }

  // Turns the text file into a list of { id, title }.
  function readPlaylistFile(text) {
    const videos = [];
    for (const rawLine of text.split('\n')) {
      const line = rawLine.trim();
      if (line === '' || line.startsWith('#')) continue;   // empty line or a note

      const [link, ...titleParts] = line.split('|');
      const id = youtubeId(link.trim());
      if (!id) continue;                                    // not a YouTube link: skip it

      videos.push({ id, title: titleParts.join('|').trim() });
    }
    return videos;
  }

  /* Each video first shows only its picture (so the page loads fast and YouTube
     isn't loaded until you choose a video). Clicking it swaps in the real player. */
  function makeVideoCard(video) {
    const card = document.createElement('figure');
    card.className = 'video';

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'video-start';
    button.setAttribute('aria-label', t(`Oynat: ${video.title || 'video'}`, `Play: ${video.title || 'video'}`));

    const thumbnail = document.createElement('img');
    thumbnail.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
    thumbnail.alt = '';
    thumbnail.loading = 'lazy';
    button.appendChild(thumbnail);

    const playSign = document.createElement('span');
    playSign.className = 'video-play';
    playSign.textContent = '▶';
    button.appendChild(playSign);

    button.addEventListener('click', () => {
      const player = document.createElement('iframe');
      player.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`;
      player.title = video.title || 'YouTube';
      player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.allowFullscreen = true;
      button.replaceWith(player);
    });

    card.appendChild(button);

    const caption = document.createElement('figcaption');
    const youtubeLink = document.createElement('a');
    youtubeLink.href = `https://www.youtube.com/watch?v=${video.id}`;
    youtubeLink.textContent = video.title || t("YouTube'da aç", 'Open on YouTube');
    caption.appendChild(youtubeLink);
    card.appendChild(caption);

    return card;
  }

  async function fillPlaylist(box) {
    let videos = [];
    try {
      // "no-cache": always ask for the latest version of the list.
      const response = await fetch(box.dataset.playlist, { cache: 'no-cache' });
      if (response.ok) videos = readPlaylistFile(await response.text());
    } catch (error) {
      // the file couldn't be loaded: show the empty note below
    }

    videos.forEach((video) => box.appendChild(makeVideoCard(video)));
    if (videos.length === 0) showEmptyNote(box);
  }

  /* ---------- start ---------- */
  document.querySelectorAll('[data-gallery]').forEach(fillGallery);
  document.querySelectorAll('[data-playlist]').forEach(fillPlaylist);
})();
