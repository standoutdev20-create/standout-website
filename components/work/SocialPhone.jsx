import Phone from '@/components/work/Phone';
import InstagramScreen from '@/components/work/InstagramScreen';
import { instagramProfiles } from '@/components/work/instagramProfiles';

/** A phone showing a brand's Instagram profile. */
export default function SocialPhone({ id, title, className }) {
  const profile = instagramProfiles[id];
  const label = `${title} Instagram page`;

  return (
    <Phone className={className}>
      <div role="img" aria-label={label} className="h-full w-full">
        <InstagramScreen profile={profile} />
      </div>
    </Phone>
  );
}
