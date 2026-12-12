import { gemColor, relativeTime } from '../lib/gems';
import type { Tag } from '../types';
import Icon from './Icon';

interface Props {
    tags: Tag[];
    onEdit: (tag: Tag) => void;
    onDelete: (tag: Tag) => void;
}

export default function TagTable({ tags, onEdit, onDelete }: Props) {
    return (
        <div className="glass table-wrap">
            <table className="tag-table">
                <thead>
                    <tr>
                        <th>Order</th>
                        <th>Name</th>
                        <th>Slug</th>
                        <th>Type</th>
                        <th>Locales</th>
                        <th className="num">Items</th>
                        <th>Updated</th>
                        <th aria-label="Actions" />
                    </tr>
                </thead>
                <tbody>
                    {tags.map((tag) => (
                        <tr key={tag.id} style={{ ['--gem' as string]: gemColor(tag.type) }}>
                            <td className="mono muted">#{tag.order_column ?? '-'}</td>
                            <td>
                                <span className="dot" aria-hidden="true" />
                                <b>{tag.name}</b>
                            </td>
                            <td className="mono muted">/{tag.slug}</td>
                            <td>{tag.type ? <span className="badge">{tag.type}</span> : <span className="muted">none</span>}</td>
                            <td>
                                {Object.keys(tag.translations.name).map((locale) => (
                                    <i key={locale} className="locale">
                                        {locale.toUpperCase()}
                                    </i>
                                ))}
                            </td>
                            <td className="num">{tag.taggables_count}</td>
                            <td className="muted">{relativeTime(tag.updated_at)}</td>
                            <td className="row-actions">
                                <button type="button" onClick={() => onEdit(tag)} aria-label={'Edit ' + tag.name}>
                                    <Icon name="edit" size={16} />
                                </button>
                                <button type="button" onClick={() => onDelete(tag)} aria-label={'Delete ' + tag.name}>
                                    <Icon name="trash" size={16} />
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
