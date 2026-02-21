

export const PER_PAGE_OPTIONS = [6, 8, 12, 20, 30];

export const STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=DM+Sans:wght@300;400;500;700&display=swap');
  
  .hero-section::before { content: ''; position: absolute; top: -120px; right: -120px; width: 500px; height: 500px; border-radius: 50%; background: radial-gradient(circle, rgba(58,149,66,0.07) 0%, transparent 70%); pointer-events: none; }
  .hero-section::after { content: ''; position: absolute; bottom: -80px; left: -80px; width: 350px; height: 350px; border-radius: 50%; background: radial-gradient(circle, rgba(58,149,66,0.05) 0%, transparent 70%); pointer-events: none; }
  
  @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
  .animate-marquee { animation: marquee 28s linear infinite; }
  .marquee-container:hover .animate-marquee { animation-play-state: paused; }
  .marquee-fade-left { background: linear-gradient(to right, #f9faf7 0%, transparent 100%); }
  .marquee-fade-right { background: linear-gradient(to left, #f9faf7 0%, transparent 100%); }
  
  .hero-title .highlight::after { content: ''; position: absolute; bottom: 6px; left: 0; right: 0; height: 4px; background: #5cb85c; border-radius: 2px; opacity: 0.5; }
  .green-divider::before, .green-divider::after { content: ''; flex: 1; height: 2px; background: linear-gradient(to right, transparent, #3A9542, transparent); }
`;
