import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Home, ChevronRight, User } from 'lucide-react';
import ImageComponent from './ImageComponent.jsx';

const apiUrl = import.meta.env.VITE_API_URL;

// Fallback backgrounds for members without a photo
const PLACEHOLDERS = [
  'from-[#1f2a44] to-[#2f5b45]',
  'from-[#8a4a14] to-[#c9972b]',
  'from-[#2d5a47] to-[#5b9a80]',
  'from-[#555] to-[#8a8a85]',
  'from-[#4a7c3a] to-[#7fae45]',
];

const Bokeh = () => (
  <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
    <span className="absolute -top-6 left-6 size-24 rounded-full bg-white/10" />
    <span className="absolute top-10 right-4 size-32 rounded-full bg-white/15" />
    <span className="absolute top-24 left-1/3 size-20 rounded-full bg-white/10" />
    <span className="absolute -bottom-8 -right-6 size-28 rounded-full bg-white/10" />
  </div>
);

const MemberCard = ({ member, index }) => (
  <li className="group relative aspect-[4/5] overflow-hidden rounded-xl bg-[var(--ds-husk)] shadow-md">
    {member.image ? (
      <ImageComponent
        imageName={member.image}
        altName={member.name}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        skeletonHeight={320}
      />
    ) : (
      <div
        className={`absolute inset-0 bg-gradient-to-b ${PLACEHOLDERS[index % PLACEHOLDERS.length]}`}
      >
        <Bokeh />
        <User
          className="absolute left-1/2 top-[38%] size-10 -translate-x-1/2 -translate-y-1/2 text-white/60"
          strokeWidth={1.5}
        />
      </div>
    )}

    {/* name + role + bio overlay */}
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent px-4 pb-4 pt-20">
      <h4 className="text-sm font-semibold leading-tight text-white">
        {member.name}
      </h4>
      <p className="mt-0.5 text-[11px] font-medium text-[var(--secondaryColor)]">
        {member.role}
      </p>
      {member.bio && (
        <p className="mt-2 line-clamp-2 text-xs leading-snug text-white/80">
          {member.bio}
        </p>
      )}
    </div>
  </li>
);

const OurTeam = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${apiUrl}/team-members`)
      .then((res) => setMembers(res.data.data || []))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  }, []);

  // Banner slides = members with photos (first 4)
  const slides = members.filter((m) => m.image).slice(0, 4);

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(
      () => setSlide((s) => (s + 1) % slides.length),
      5000,
    );
    return () => clearInterval(id);
  }, [slides.length]);

  return (
    <section className="brandGradientBg text-[var(--primaryColor)]">
      {/* ───────── Hero ───────── */}
      <header className="border-b-4 border-[var(--secondaryColor)] bg-[var(--primaryColor)] text-[var(--ds-rice)]">
        <div className="ds-container px-6 pb-14 pt-8 lg:pb-16">
          <nav className="mb-6 flex items-center gap-2 text-xs">
            <Link
              to="/"
              className="flex items-center gap-1 opacity-80 hover:opacity-100"
            >
              <Home className="size-3" /> Home
            </Link>
            <ChevronRight className="size-3 opacity-60" />
            <span className="text-[var(--secondaryColor)]">Our Team</span>
          </nav>
          <h1 className="text-[clamp(2.25rem,7vw,4.5rem)] font-black uppercase leading-none tracking-tight">
            Meet our team
          </h1>
          <p className="mt-4 text-sm opacity-80">
            The people behind every grain of quality rice
          </p>
        </div>
      </header>

      <div className="ds-container px-6 py-12 lg:py-16">
        {/* ───────── Management banner ───────── */}
        {slides.length > 0 && (
          <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-2xl shadow-xl lg:aspect-[7/3]">
            {slides.map((m, i) => (
              <div
                key={m._id}
                className={`absolute inset-0 transition-opacity duration-700 ${
                  i === slide ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <ImageComponent
                  imageName={m.image}
                  altName={m.name}
                  className="h-full w-full object-contain"
                  skeletonHeight={400}
                />
              </div>
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-6 left-6 text-white lg:bottom-8 lg:left-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--secondaryColor)]">
                Our Team
              </p>
              <h2 className="mt-1 text-xl font-bold lg:text-2xl">
                Our Management Team
              </h2>
              <p className="text-xs opacity-80">
                Board of directors and managers
              </p>
            </div>
            {slides.length > 1 && (
              <div className="absolute bottom-6 right-6 flex gap-1.5">
                {slides.map((m, i) => (
                  <button
                    key={m._id}
                    onClick={() => setSlide(i)}
                    aria-label={`Show slide ${i + 1}`}
                    className={`h-1 rounded-full transition-all ${
                      i === slide
                        ? 'w-5 bg-[var(--secondaryColor)]'
                        : 'w-2 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ───────── Leadership grid ───────── */}
        <div className="mt-14 text-center lg:mt-20">
          <p className="flex items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] opacity-70">
            <span className="h-px w-5 bg-current" />
            Our Team
            <span className="h-px w-5 bg-current" />
          </p>
          <h3 className="mt-2 text-[clamp(1.5rem,4vw,2.25rem)] font-black uppercase tracking-tight">
            Leadership &amp; Team
          </h3>
        </div>

        <div className="mt-8 lg:mt-10">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[4/5] animate-pulse rounded-xl bg-[var(--ds-chaff)]"
                />
              ))}
            </div>
          ) : members.length === 0 ? (
            <p className="text-center text-lg opacity-70">
              No team members listed.
            </p>
          ) : (
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {members.map((member, i) => (
                <MemberCard key={member._id} member={member} index={i} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default OurTeam;
