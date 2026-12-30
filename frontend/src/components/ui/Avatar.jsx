import { getAssetUrl } from '../../context/UniversityContext';

export default function Avatar({ src, firstName = '', lastName = '', size = 'md', className = '' }) {
  const sizes = {
    xs: 'w-7 h-7 text-[11px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-24 h-24 text-2xl',
  };

  const initials = `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase() || 'U';
  const imageUrl = getAssetUrl(src);

  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={`${firstName} ${lastName}`.trim() || 'User avatar'}
        className={`${sizes[size] || sizes.md} rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizes[size] || sizes.md} rounded-full bg-indigo-100 text-indigo-700 font-semibold flex items-center justify-center border border-indigo-200/70 shrink-0 ${className}`}
    >
      {initials}
    </div>
  );
}
