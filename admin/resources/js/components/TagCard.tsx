import type { DragEvent } from 'react';
import { gemColor, relativeTime } from '../lib/gems';
import type { Tag } from '../types';
import Icon from './Icon';

interface Props {
    tag: Tag;
    selected?: boolean;
    draggable?: boolean;
    onEdit: (tag: Tag) => void;
    onDragStart?: (event: DragEvent, tag: Tag) => void;
    onDragOver?: (event: DragEvent, tag: Tag) => void;
    onDrop?: (event: DragEvent, tag: Tag) => void;
}

export default function TagCard({ tag, selected = false, draggable = false, onEdit, onDragStart, onDragOver, onDrop }: Props) {
    const color = gemColor(tag.type);
    const locales = Object.keys(tag.translations.name);

    return (
        <article
            className={'tag-card glass' + (selected ? ' is-selected' : '')}
            style={{ ['--gem' as string]: color }}
            draggable={draggable}
            onDragStart={(event) => onDragStart?.(event, tag)}
            onDragOver={(event) => onDragOver?.(event, tag)}
            onDrop={(event) => onDrop?.(event, tag)}
            onDoubleClick={() => onEdit(tag)}
            aria-label={'Tag ' + tag.name}
        >
            <div className="tag-card__top">
                <span className="gem" aria-hidden="true">
                    <Icon name="tag" size={20} />
                </span>
                {tag.type && <span className="badge">{tag.type}</span>}
            </div>
            <h3 className="tag-card__name">{tag.name}</h3>
            <div className="tag-card__slug mono">/{tag.slug}</div>
            <div className="tag-card__meta">
                <div>
                    <b>{tag.taggables_count}</b>items
                </div>
                <div>
                    <b>#{tag.order_column ?? '-'}</b>order
                </div>
                <div className="tag-card__right">
                    <span className="locales">
                        {locales.map((locale) => (
                            <i key={locale} className="locale">
                                {locale.toUpperCase()}
                            </i>
                        ))}
                    </span>
                    <span className="muted">{relativeTime(tag.updated_at)}</span>
                </div>
            </div>
            <button type="button" className="tag-card__edit" onClick={() => onEdit(tag)} aria-label={'Edit ' + tag.name}>
                <Icon name="edit" size={15} />
            </button>
            {draggable && (
                <span className="tag-card__drag" aria-hidden="true">
                    <Icon name="drag" size={15} />
                </span>
            )}
        </article>
    );
}
