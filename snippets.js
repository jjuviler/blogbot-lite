// snippets.js

// add featured snippet code to the body of the post
function createFeaturedSnippets(htmlString) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    // Get all h2 elements
    const h2s = Array.from(doc.querySelectorAll('h2'));

    h2s.forEach((h2, index) => {
        if (h2.textContent.includes('[fs]')) {
            // Clean the h2 text
            const cleanH2Text = h2.textContent.replace('[fs]', '').trim();
            let nextElement = h2.nextElementSibling;
            let items = [cleanH2Text];
            let foundNumberedH3 = false;

            // Continue until the next h2 or the end of the document
            while (nextElement && !(nextElement.tagName === 'H2')) {
                if (nextElement.tagName === 'H3' && /^\d+\./.test(nextElement.textContent)) {
                    foundNumberedH3 = true;
                    items.push(nextElement.textContent.replace(/^\d+\.\s*/, ''));
                }
                nextElement = nextElement.nextElementSibling;
            }

            // Determine snippet type based on whether a numbered h3 was found
            let newHtml;
            if (foundNumberedH3) {
                newHtml = createFsListCode(items);
            } else {
                // Find the first paragraph after h2 if no numbered h3 is found
                nextElement = h2.nextElementSibling;
                while (nextElement && !(nextElement.tagName === 'H2' || nextElement.tagName === 'P')) {
                    nextElement = nextElement.nextElementSibling;
                }
                if (nextElement && nextElement.tagName === 'P') {
                    items.push(nextElement.innerHTML);
                    nextElement.remove();
                }
                newHtml = createFsParagraphCode(items);
            }

            const frag = document.createRange().createContextualFragment(newHtml);
            h2.replaceWith(frag);
        }
    });

    return doc.body.innerHTML;
}

// creates paragraph featured snippet code
function createFsParagraphCode(items) {
  var uid = crypto.randomUUID();
  var name = 'featured_snippet-' + uid;
  var paragraphJson = JSON.stringify(items[1]).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  var headerJson    = JSON.stringify(items[0]).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  return '{% module_block module "' + name + '" %}' +
    '{% module_attribute "path" is_json="true" %}{% raw %}"/_Web Team Assets/Component Modules/modules/featuredSnippet"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "label" is_json="true" %}{% raw %}"' + name + '"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "content_type" is_json="true" %}{% raw %}"paragraph"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "paragraph" is_json="true" %}{% raw %}' + paragraphJson + '{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "header" is_json="true" %}{% raw %}' + headerJson + '{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "style" is_json="true" %}{% raw %}{"theme":"white","paddingTop":"xs","paddingBottom":"xs"}{% endraw %}{% end_module_attribute %}' +
    '{% end_module_block %}';
}

// creates list featured snippet code
function createFsListCode(items) {
  var uid          = crypto.randomUUID();
  var name         = 'featured_snippet-' + uid;
  var listItemsJson = JSON.stringify(items.slice(1)).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  var headerJson   = JSON.stringify(items[0]).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  return '{% module_block module "' + name + '" %}' +
    '{% module_attribute "path" is_json="true" %}{% raw %}"/_Web Team Assets/Component Modules/modules/featuredSnippet"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "label" is_json="true" %}{% raw %}"' + name + '"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "content_type" is_json="true" %}{% raw %}"ordered_list"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "listItems" is_json="true" %}{% raw %}' + listItemsJson + '{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "header" is_json="true" %}{% raw %}' + headerJson + '{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "style" is_json="true" %}{% raw %}{"theme":"white","paddingTop":"xs","paddingBottom":"xs"}{% endraw %}{% end_module_attribute %}' +
    '{% end_module_block %}';
}

// creates FAQ accordion module
function createFaqAccordion(htmlString) {
  const doc = new DOMParser().parseFromString(htmlString, 'text/html');

  if (htmlString.includes('Component Modules/modules/accordion')) return htmlString;

  const faqPattern = /frequently asked questions/i;
  const h2s = Array.from(doc.querySelectorAll('h2'));

  const matches = h2s.filter(h2 => {
    const t = h2.textContent;
    return faqPattern.test(t) || t.includes('FAQ');
  });

  if (matches.length !== 1) return htmlString;
  const faqH2 = matches[0];

  const section = [];
  let el = faqH2.nextElementSibling;
  while (el && el.tagName !== 'H2') {
    section.push(el);
    el = el.nextElementSibling;
  }

  const firstMeaningful = section.find(e => e.textContent.trim() !== '');
  if (!firstMeaningful || firstMeaningful.tagName !== 'H3') return htmlString;
  if (section.some(e => /^H[2456]$/.test(e.tagName))) return htmlString;

  const pairs = [];
  let i = 0;
  while (i < section.length) {
    if (section[i].tagName !== 'H3') { i++; continue; }
    const question = section[i].textContent.trim();
    i++;
    const answerParts = [];
    while (i < section.length && section[i].tagName !== 'H3') {
      answerParts.push(section[i]);
      i++;
    }
    const nonEmptyParts = answerParts.filter(e => e.textContent.trim() !== '');
    if (!nonEmptyParts.length) return htmlString;
    if (nonEmptyParts.some(e => e.tagName !== 'P')) return htmlString;
    const answer = nonEmptyParts.map(e => '<p>' + e.innerHTML.replace(/"/g, "'").trim() + '</p>').join('');
    pairs.push({ question, answer });
  }

  if (!pairs.length) return htmlString;

  const accordionJson = pairs.map(function(p) {
    return JSON.stringify({
      accordionItemLabel: p.question,
      content: p.answer,
      headingLevel: 'h3',
      in_schema: true,
      mediaType: 'no_media',
      badge_options: { badge_type: 'none', badge_text: '' }
    });
  }).join(',').replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

  const faqUid = crypto.randomUUID();
  const faqName = 'widget_faq_' + faqUid;
  const hubl = '{% module_block module "' + faqName + '" %}' +
    '{% module_attribute "path" is_json="true" %}{% raw %}"/_Web Team Assets/Component Modules/modules/accordion"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "label" is_json="true" %}{% raw %}"(CSOL) Accordion"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "schema_version" is_json="true" %}{% raw %}2{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "tag" is_json="true" %}{% raw %}"module"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "css" is_json="true" %}{% raw %}{}{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "child_css" is_json="true" %}{% raw %}{}{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "accordion" is_json="true" %}{% raw %}[' + accordionJson + ']{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "accordionStyle" is_json="true" %}{% raw %}"card"{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "style" is_json="true" %}{% raw %}{"theme":"white","paddingTop":"xs","paddingBottom":"xs"}{% endraw %}{% end_module_attribute %}' +
    '{% module_attribute "seo" is_json="true" %}{% raw %}{"seoSchema":"FAQPage"}{% endraw %}{% end_module_attribute %}' +
    '{% end_module_block %}';

  const placeholder = '__HUBL_FAQ_ACCORDION__';
  const ph = doc.createElement('p');
  ph.textContent = placeholder;
  faqH2.insertAdjacentElement('afterend', ph);
  section.forEach(function(e) { e.remove(); });

  return doc.body.innerHTML.split(placeholder).join('\n' + hubl + '\n');
}
