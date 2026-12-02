import { Link } from 'react-router-dom';

export default function KeyedSpecimens({ keys, images }) {
  const ids = [...new Set(keys.map((k) => k.image_id))].filter((id) => images[id]);
  if (!ids.length) return null;
  return (
    <div className="mt-10 grid grid-cols-2 gap-3 text-left sm:grid-cols-4">
      {ids.map((id) => (
        <Link key={id} to={`/steeplechase?image=${id}`} className="group overflow-hidden rounded-lg border border-border bg-card hover:border-primary/40">
          <img src={images[id].file_url} alt="" className="h-24 w-full object-cover" />
          <p className="line-clamp-2 p-2 text-[11.5px] leading-snug">{images[id].title}</p>
        </Link>
      ))}
    </div>
  );
}
