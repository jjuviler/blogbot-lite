// youtube.js

var _ytVideos = [];

function convertYouTubeLinksToModules(htmlString) {
  _ytVideos = [];
  var ytIndex = 0;
  var YT_REGEX = /^https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?(?:[^#]*&)?v=|youtu\.be\/)([A-Za-z0-9_-]{11})/;
  var parser = new DOMParser();
  var doc = parser.parseFromString(htmlString, 'text/html');

  Array.from(doc.querySelectorAll('p')).forEach(function(p) {
    var text = p.textContent.trim();
    var match = text.match(YT_REGEX);
    if (!match) return;

    var aEls = p.querySelectorAll('a');
    var isPlainUrl = p.children.length === 0 && p.textContent.trim() === text;
    var isSelfLinkedAnchor = aEls.length === 1 &&
      aEls[0].textContent.trim() === text &&
      p.children.length === 1;
    if (!isPlainUrl && !isSelfLinkedAnchor) return;

    var placeholder = '__YT_' + ytIndex + '__';
    _ytVideos.push({ placeholder: placeholder, videoId: match[1] });
    ytIndex++;
    p.replaceWith(doc.createTextNode(placeholder));
  });

  return doc.body.innerHTML;
}

function buildYouTubeModuleHubL(videoId, videoTitle, uid) {
  if (!uid) uid = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
  var safeTitle  = (videoTitle || '').replace(/"/g, '\\"').replace(/'/g, "\\'");
  var videoUrl   = 'https://www.youtube.com/watch?v=' + videoId;
  var thumbUrl   = 'https://i.ytimg.com/vi/' + videoId + '/maxresdefault.jpg';
  var embedUrl   = 'https://www.youtube-nocookie.com/embed/' + videoId + '?feature=oembed';
  return (
    '{% module "blog_video_embed_youtube-' + uid + '"\n' +
    '  path="/_Web Team Assets/Blog/modules/blog-video-embed",\n' +
    '  label="Video Embed",\n' +
    '  embed_type="external_video",\n' +
    '  embed={\n' +
    '    "source_type": "oembed",\n' +
    '    "oembed_url": "' + videoUrl + '",\n' +
    '    "oembed_response": {\n' +
    '      "type": "video",\n' +
    '      "version": "1.0",\n' +
    '      "provider_name": "YouTube",\n' +
    '      "provider_url": "https://www.youtube.com/",\n' +
    '      "title": "' + safeTitle + '",\n' +
    '      "thumbnail_url": "' + thumbUrl + '",\n' +
    '      "thumbnail_width": 1280,\n' +
    '      "thumbnail_height": 720,\n' +
    '      "width": 1280,\n' +
    '      "height": 720,\n' +
    '      "html": \'<iframe width="1280" height="720" src="' + embedUrl + '" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen title="' + safeTitle + '"></iframe>\'\n' +
    '    }\n' +
    '  }\n' +
    '%}'
  );
}

async function resolveYouTubeEmbeds(htmlString) {
  if (!_ytVideos.length) return htmlString;

  await Promise.all(_ytVideos.map(async function(v) {
    try {
      var oembedUrl = 'https://www.youtube.com/oembed?url=' +
        encodeURIComponent('https://www.youtube.com/watch?v=' + v.videoId) + '&format=json';
      var resp = await fetch(oembedUrl);
      if (resp.ok) {
        var data = await resp.json();
        v.videoTitle = data.title || '';
      } else {
        v.videoTitle = '';
      }
    } catch(e) {
      v.videoTitle = '';
    }
  }));

  _ytVideos.forEach(function(v) {
    var uid = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    htmlString = htmlString.split(v.placeholder).join(buildYouTubeModuleHubL(v.videoId, v.videoTitle, uid));
  });

  return htmlString;
}
