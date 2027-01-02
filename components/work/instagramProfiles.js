// Profile details for the Instagram screens. Counts are a snapshot, so update
// them here when the accounts change.
const dir = '/work-phones';
const highlights = (id, labels) => labels.map((label, i) => ({ label, image: `${dir}/ig/${id}-hl-${i + 1}.webp` }));
const images = (id) => ({ avatar: `${dir}/ig/${id}-avatar.webp`, posts: `${dir}/ig/${id}-posts.webp` });

export const instagramProfiles = {
  bhagyashree: {
    ...images('bhagyashree'),
    handle: 'bhagyashree_wellness_center_',
    name: 'Bhagyashree Wellness Center | Ayurvedic Store',
    time: '19:13',
    stats: { posts: '6', followers: '15', following: '2' },
    bio: ['Your Trusted Ayurvedic Wellness Store in Nagpur', 'Ayurvedic Medicines | Herbal Products', 'Wholesale & Retail Available', 'Visit Us: Sitabuldi, Nagpur'],
    highlights: [],
    reels: false,
    shortFeed: true, // only two rows of posts, so don't stretch them to fill
  },
  homique: {
    ...images('homique'),
    handle: 'homique_guide',
    name: 'Homique Guide',
    time: '19:15',
    stats: { posts: '13', followers: '194', following: '26' },
    bio: ['Your Trusted Real Estate Guide', '🏠 Property Tips & Market Insights', '🌍 India | UK | USA', '📈 Helping You Make Better Decisions'],
    highlights: [],
  },
  lemce: {
    ...images('lemce'),
    handle: 'lemce.wholesale',
    name: 'LEMCE Wholesale & Hosiery Wholesale',
    time: '19:14',
    stats: { posts: '21', followers: '184', following: '1' },
    bio: ['Socks | Innerwear | Winterwear | Babywear', 'Bulk Order | Retailers | Distributors', 'Sadar Bazar'],
    highlights: highlights('lemce', ['Slippers', 'Socks', 'Winterwear', 'Wholesale']),
  },
  meteoroid: {
    ...images('meteoroid'),
    handle: 'meteoroidluxuriousstone',
    name: 'Meteoroid | Luxurious Stones',
    time: '19:15',
    stats: { posts: '276', followers: '280', following: '276' },
    bio: ['🪨 Premium Natural Stone Specialists', '✨ Luxury Walls • Timeless Designs', '🏡 Interior & Exterior Stone Solutions'],
    highlights: highlights('meteoroid', ['Products', 'Projects', 'Textures']),
  },
};
