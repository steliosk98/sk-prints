'use strict';
const select = selector => document.querySelector(selector);
const homeTitle = document.title;
const cards = select('#cards');
const filters = select('#filters');
const dialog = select('dialog');
const content = select('#content');
const views = [...document.querySelectorAll('.views button')];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + name);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}
function choose(buttons, active) {
  for (const button of buttons) button.setAttribute('aria-pressed', button === active);
}
views.forEach((button, i) => button.onclick = () => {
  choose(views, button);
  cards.classList.toggle('list', i === 1);
});

function showDialog(title, label, media) {
  dialog.classList.toggle('bio', !media);
  const info = element('div', 'info');
  const heading = element('h2', '', title);
  heading.id = 'modal-title';
  info.append(element('div', 'category', label), heading);
  content.replaceChildren();
  if (media) content.append(media);
  content.append(info);
  dialog.showModal();
  content.scrollTop = 0;
  return info;
}
function dismiss() {
  if (!dialog.dataset.project) return dialog.close();
  if (history.state?.fromGallery) return history.back();
  history.replaceState(null, '', '#projects');
  syncProject();
  select('#projects').focus({preventScroll:true});
  select('#projects').scrollIntoView({behavior:'instant'});
}
select('.dismiss').onclick = dismiss;
dialog.oncancel = e => {
  e.preventDefault();
  dismiss();
};
dialog.onclick = e => {
  if (e.target === dialog) dismiss();
};
select('#bio').onclick = () => {
  const info = showDialog('Stelios Kiliaris', 'About SK Prints');
  const browse = element('a', 'primary', 'Browse projects');
  browse.href = '#projects';
  browse.append(icon('down'));
  browse.onclick = () => dialog.close();
  info.append(element('p', '', 'I’m Stelios. SK Prints is where I share my own 3D designs and projects by other makers. Each guest design links back to its creator.'),
    element('p', '', 'Open a project to see its gallery, read the design notes, and download the available model files.'), browse);
};

function galleryImages(project) {
  const photos = (project.photos || []).map(photo => ({
    ...photo, src: project.path + 'photos/' + encodeURIComponent(photo.file)
  }));
  const renders = project.renders.map((file, i) => ({
    src: project.path + 'renders/' + encodeURIComponent(file),
    label: project.renderLabels?.[i] || 'Render ' + (i+1),
    alt: project.renderAlts?.[i] || project.title + ', view ' + (i+1)
  }));
  return [...renders, ...photos];
}
function shareButton() {
  const button = element('button', 'share');
  const label = element('span', 'sr-only', 'Copy project link');
  label.setAttribute('role','status');
  button.title = 'Copy project link';
  button.append(icon('link'), label);
  button.onclick = async () => {
    const url = location.href;
    try {
      await navigator.clipboard.writeText(url);
      button.firstChild.replaceWith(icon('check'));
      label.textContent = button.title = 'Link copied';
      label.className = 'copied';
      setTimeout(() => {
        button.firstChild.replaceWith(icon('link'));
        label.className = 'sr-only';
        label.textContent = button.title = 'Copy project link';
      }, 2000);
    } catch {
      window.prompt('Copy this project link', url);
    }
  };
  return button;
}

const routes = new Map();
function syncProject() {
  const project = routes.get(location.hash);
  if (!project) {
    document.title = homeTitle;
    if (dialog.dataset.project) {
      delete dialog.dataset.project;
      dialog.close();
    }
    return;
  }
  if (dialog.dataset.project === project.id) return;
  if (dialog.open) dialog.close();
  dialog.dataset.project = project.id;
  document.title = project.title + ' — SK Prints';
  openProject(project);
}

function projectCredit(credit) {
  const row = element('div', 'credit');
  const source = element('a', '', credit.designer + ' on ' + credit.source);
  source.href = credit.url;
  source.append(icon('out'));
  const license = element('a', '', credit.license);
  license.href = credit.licenseUrl;
  for (const link of [source, license]) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  row.append('Original design by ', source, license);
  return row;
}

function openProject(project) {
  const media = element('div', 'media');
  const images = galleryImages(project);
  const picture = element('img');
  const full = element('a','full');
  full.target = '_blank';
  full.rel = 'noopener';
  const caption = element('span','render-label');
  function showImage({src, alt, label}) {
    picture.src = full.href = src;
    picture.alt = alt;
    caption.textContent = label;
    full.setAttribute('aria-label', label + ' — Open full-size image in a new tab');
    full.setAttribute('aria-description', alt);
  }
  showImage(images[0]);
  full.append(picture);
  const bar = element('span','render-bar');
  bar.append(caption, icon('out'));
  full.append(bar);
  media.append(full);
  if (images.length > 1) {
    const angles = element('div', 'angles');
    angles.setAttribute('role', 'group');
    angles.setAttribute('aria-label', 'Project gallery');
    images.forEach((image, i) => {
      const button = element('button');
      const thumbnail = element('img');
      thumbnail.src = image.src;
      thumbnail.alt = '';
      button.append(thumbnail);
      button.setAttribute('aria-label', 'View image ' + (i+1) + ' — ' + image.label);
      button.onclick = () => {
        showImage(image);
        choose(angles.children, button);
      };
      angles.append(button);
    });
    angles.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'ArrowLeft'
        ? e.target.previousElementSibling || angles.lastChild
        : e.target.nextElementSibling || angles.firstChild;
      next.focus();
      next.click();
    };
    choose(angles.children, angles.firstChild);
    media.append(angles);
  }
  const info = showDialog(project.title, project.category, media);
  if (project.credit) info.append(projectCredit(project.credit));
  info.append(element('p','',project.description));
  if (project.dimensions) {
    const size = element('div','size');
    size.append(element('span','',project.dimensionLabel || 'Dimensions'),element('strong','',project.dimensions));
    info.append(size);
  }
  const actions = element('div','actions');
  actions.setAttribute('role','group');
  actions.setAttribute('aria-label','Downloads and sharing');
  info.append(actions);
  if (project.files.length > 1) actions.classList.add('variants');
  project.files.forEach((file, i) => {
    const format = file.split('.').pop().toUpperCase();
    const label = project.fileLabels?.[i] || (project.files.length === 1 ? 'Download ' + format : file);
    const link = element('a', i === 0 ? 'primary' : 'part', label);
    if (project.fileLabels?.[i]) link.append(element('span','format',format));
    if (!label.startsWith('Download')) link.prepend(element('span','sr-only','Download '));
    link.append(icon('file'));
    link.href = project.path + 'models/' + encodeURIComponent(file);
    link.download = file;
    actions.append(link);
  });
  actions.append(shareButton());
  if (project.notes) info.append(element('h3','','Print notes'),element('p','',project.notes));
  if (project.assembly) {
    const assembly = element('details','assembly');
    assembly.append(element('summary','','Assembly'),element('p','',project.assembly));
    info.append(assembly);
  }
  if (project.status) info.append(element('small', '', project.status));
}
function card(project, featured) {
  const button = element('a','card');
  button.href = '#project/' + encodeURIComponent(project.id);
  button.setAttribute('aria-haspopup','dialog');
  const visual = element('span','visual');
  const image = element('img');
  image.src = project.path + 'renders/' + encodeURIComponent(project.renders[0]);
  image.alt = '';
  image.loading = 'lazy';
  image.decoding = 'async';
  visual.append(image);
  const caption = element('span','caption');
  const name = element('span');
  const meta = element('span','category', project.category);
  const formats = new Set(project.files.map(file => file.split('.').pop().toUpperCase()));
  if (formats.size) meta.append(element('span','formats', [...formats].join(' / ')));
  name.append(element('strong','',project.title),meta);
  if (project.credit) name.append(element('span', 'byline', 'Design by ' + project.credit.designer));
  if (featured) {
    button.classList.add('featured');
    const more = element('span','details','View project');
    more.append(icon('out'));
    caption.append(meta, name, element('span','summary',project.description), more);
  } else caption.append(name,icon('out'));
  button.append(visual,caption);
  button.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.pushState({fromGallery:true}, '', button.hash);
    syncProject();
  };
  return button;
}
async function json(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Cannot load ' + path);
  return response.json();
}
async function init() {
  const ids = await json('projects/index.json?v=7');
  const projects = await Promise.all(ids.map(async id => {
    const path = 'projects/' + encodeURIComponent(id) + '/';
    return { ...await json(path + 'project.json?v=2'), id, path };
  }));
  select('.controls').hidden = projects.length < 2;
  for (const project of projects) routes.set('#project/' + encodeURIComponent(project.id), project);
  const categories = new Set(projects.map(p => p.category));
  for (const category of ['All', ...categories]) {
    const button = element('button','',category);
    button.onclick = () => {
      choose(filters.children,button);
      const visible = projects.filter(p => category === 'All' || p.category === category);
      select('#count').textContent = String(visible.length).padStart(2,'0');
      select('#results').textContent = category + ' · ' + visible.length + (visible.length === 1 ? ' project' : ' projects');
      cards.replaceChildren(...visible.map(project => card(project, projects.length === 1)));
      if (!visible.length) {
        const placeholder = element('div','upcoming');
        placeholder.append(element('span','category','In progress'),element('h3','','New projects coming soon'));
        cards.append(placeholder);
      }
    };
    filters.append(button);
  }
  filters.firstChild.click();
  filters.hidden = categories.size < 2;
  addEventListener('hashchange', syncProject);
  syncProject();
  if (location.hash === '#projects') select('#projects').scrollIntoView({behavior:'instant'});
}
init().catch(error => {
  console.error(error);
  const retry = element('button','primary','Retry');
  retry.onclick = () => location.reload();
  cards.replaceChildren(element('p','','Could not load projects.'),retry);
}).finally(() => cards.setAttribute('aria-busy','false'));
