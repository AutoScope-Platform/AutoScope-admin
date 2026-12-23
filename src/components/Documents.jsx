/** Uploaded documents and photos: images show as previews, other files (PDFs) as tiles. */
import Icon from './Icon.jsx';
import { label } from './ui.jsx';
import { fileUrl, isImage } from '../lib/files.js';

export function Documents({ docs }) {
  if (!docs?.length) return <p className="muted">No documents uploaded.</p>;
  return (
    <div className="doc-grid">
      {docs.map((d) => {
        const href = fileUrl(d.url);
        return (
          <a key={d.id} className="doc-card" href={href} target="_blank" rel="noreferrer"
            title={`Open ${label(d.doc_type)} in a new tab`}>
            {isImage(d) && href ? (
              <img src={href} alt={label(d.doc_type)} loading="lazy" />
            ) : (
              <span className="doc-file"><Icon name="document" size={28} /><small>{(d.filename || '').split('.').pop()?.toUpperCase() || 'FILE'}</small></span>
            )}
            <span className="doc-caption">
              <strong>{label(d.doc_type)}</strong>
              <small className="faint">{d.filename}</small>
            </span>
          </a>
        );
      })}
    </div>
  );
}

export function Photos({ images, title }) {
  if (!images?.length) return <p className="muted">No photos.</p>;
  return (
    <div className="photo-grid">
      {images.map((img, i) => {
        const href = fileUrl(img.url);
        return (
          <a key={img.url || i} href={href} target="_blank" rel="noreferrer">
            <img src={fileUrl(img.thumb_url) || href} alt={`Photo ${i + 1} of ${title}`} loading="lazy" />
          </a>
        );
      })}
    </div>
  );
}
