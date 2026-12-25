'use strict';
const select = selector => document.querySelector(selector);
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
  dialog.scrollTop = 0;
  return info;
}
select('.dismiss').onclick = () => dialog.close();
dialog.onclick = e => {
  if (e.target === dialog) dialog.close();
};
select('#bio').onclick = () => {
  const info = showDialog('Stelios Kiliaris', 'About SK Prints');
  const browse = element('a', 'primary', 'Browse projects');
  browse.href = '#projects';
  browse.append(icon('down'));
  browse.onclick = () => dialog.close();
  info.append(element('p', '', 'I’m Stelios. SK Prints is where I share my custom 3D prints, from practical parts for everyday use to experiments with texture and form.'),
    element('p', '', 'Open a project to see its renders, read the design notes, and download the available model files.'), browse);
};

function renderImage(project, i) {
  const image = element('img');
  image.src = project.path + 'renders/' + encodeURIComponent(project.renders[i]);
  image.alt = '';
  return image;
}
function openProject(project) {
  const media = element('div', 'media');
  const picture = renderImage(project, 0);
  picture.alt = project.title;
  media.append(picture);
  if (project.renders.length > 1) {
    const angles = element('div', 'angles');
    project.renders.forEach((file, i) => {
      const button = element('button');
      const thumbnail = renderImage(project, i);
      button.append(thumbnail);
      button.setAttribute('aria-label', 'View render ' + (i+1));
      button.onclick = () => {
        picture.src = thumbnail.src;
        picture.alt = project.title + ', view ' + (i+1);
        choose(angles.children, button);
      };
      angles.append(button);
    });
    choose(angles.children, angles.firstChild);
    media.append(angles);
  }
  const info = showDialog(project.title, (project.sample ? 'Sample / ' : '') + project.category, media);
  info.append(element('p','',project.description));
  if (project.notes) info.append(element('p','',project.notes));
  if (project.dimensions) info.append(element('small','',project.dimensions));
  project.files.forEach(file => {
    const label = project.files.length === 1 ? 'Download ' + file.split('.').pop().toUpperCase() : file;
    const link = element('a', 'primary', label);
    link.append(icon('file'));
    link.href = project.path + 'models/' + encodeURIComponent(file);
    link.download = file;
    info.append(link);
  });
  if (project.sample) info.append(element('small', '', 'Sample design · Not physically test-printed'));
}
function card(project) {
  const button = element('button','card');
  const visual = element('span','visual');
  visual.append(renderImage(project, 0));
  if (project.sample) visual.append(element('span','tag','Sample'));
  const caption = element('span','caption');
  const name = element('span');
  name.append(element('strong','',project.title),element('span','category',project.category));
  caption.append(name,icon('out'));
  button.append(visual,caption);
  button.onclick = () => openProject(project);
  return button;
}
async function json(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Cannot load ' + path);
  return response.json();
}
async function init() {
  const ids = await json('projects/index.json');
  const entries = await Promise.all(ids.map(async id => {
    const path = 'projects/' + encodeURIComponent(id) + '/';
    return { ...await json(path + 'project.json'), path };
  }));
  const originals = entries.filter(p => !p.sample);
  const projects = originals.length ? originals : entries;
  const categories = new Set(projects.map(p => p.category));
  for (const category of ['All', ...categories]) {
    const button = element('button','',category);
    button.onclick = () => {
      choose(filters.children,button);
      const visible = projects.filter(p => category === 'All' || p.category === category);
      select('#count').textContent = String(visible.length).padStart(2,'0');
      cards.replaceChildren(...visible.map(card));
    };
    filters.append(button);
  }
  filters.firstChild.click();
}
init().catch(error => {
  console.error(error);
  cards.textContent = 'Could not load projects. Please refresh the page.';
});
