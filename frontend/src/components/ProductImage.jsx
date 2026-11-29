import { imageUrl } from '../utils.js';

export default function ProductImage({ src, alt, ...rest }) {
  return (
    <img
      src={imageUrl(src)}
      alt={alt}
      loading="lazy"
      onError={(e) => {
        if (!e.currentTarget.src.endsWith('/placeholder.svg')) e.currentTarget.src = '/placeholder.svg';
      }}
      {...rest}
    />
  );
}
