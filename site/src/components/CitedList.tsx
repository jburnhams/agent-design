import { Chip } from './bits';
export const CitedList = ({ ids }: { ids: string[] }) => <span className="inline-flex flex-wrap gap-1.5 align-middle">{ids.map((i) => <Chip key={i} id={i} />)}</span>;
