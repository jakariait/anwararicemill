import { useEffect, useState } from 'react';
import axios from 'axios';
import ImageComponent from './ImageComponent.jsx';

const apiUrl = import.meta.env.VITE_API_URL;

const OurTeam = () => {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    axios
      .get(`${apiUrl}/team-members`)
      .then((res) => {
        setMembers(res.data.data || []);
      })
      .catch(() => {
        setMembers([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <section className="bg-[var(--ds-rice)] text-[var(--primaryColor)]">
      <header className="brandGradientBg">
        <div className="ds-container px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <h2
            className="font-serif text-[clamp(2rem,5vw,3.5rem)] leading-[1.1] tracking-tight mb-6 lg:mb-8"
            style={{ fontFamily: "'Fraunces', 'Jost', serif" }}
          >
            The people who mill your rice
          </h2>
          <div className="h-[1px] w-20 bg-[var(--secondaryColor)] mb-6 lg:mb-8" />
          <p
            className="max-w-48 text-lg leading-relaxed text-[color-mix(in_srgb,var(--primaryColor)_75%,white)]"
            style={{ fontFamily: "'Jost', sans-serif" }}
          >
            Anowara Rice Mill is run by millers, graders, packers and drivers.
            Every sack reaches your door through their hands.
          </p>
        </div>
      </header>

      <div className="ds-container px-6 pb-16 lg:pb-24">
        <h3
          className="font-serif text-[clamp(1.5rem,3vw,2rem)] leading-[1.2] mb-10 lg:mb-14"
          style={{ fontFamily: "'Fraunces', 'Jost', serif" }}
        >
          Meet the team
        </h3>

        {loading ? (
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {[1, 2, 3, 4, 5, 6].map((_, i) => (
              <div key={i} className="h-56 flex flex-col gap-4">
                <div className="h-40 w-full rounded-lg bg-muted/30 animate-pulse" />
                <div className="h-4 w-24 rounded bg-muted/30 animate-pulse" />
                <div className="h-3 w-full rounded bg-muted/30 animate-pulse" />
              </div>
            ))}
          </div>
        ) : members.length === 0 ? (
          <p className="text-lg text-[color-mix(in_srgb,var(--primaryColor)_75%,white)]">
            No team members listed.
          </p>
        ) : (
          <ul className="grid gap-10 lg:gap-14 lg:grid-cols-3 divide-y divide-[var(--ds-chaff)] lg:divide-y-0">
            {members.map((member) => (
              <li
                key={member._id}
                className="border-b border-[var(--ds-chaff)] lg:border-b-0 lg:col-span-1"
              >
                <figure className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
                  {member.image ? (
                    <ImageComponent
                      imageName={member.image}
                      altName={member.name}
                      className="h-24 w-24 object-cover rounded-full border border-[var(--ds-chaff)] bg-[var(--ds-husk)]"
                      skeletonHeight={96}
                    />
                  ) : (
                    <div className="h-24 w-24 rounded-full border border-[var(--ds-chaff)] bg-[var(--ds-husk)] flex items-center justify-center text-muted-foreground text-xs">
                      <svg
                        className="size-8"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.5}
                        viewBox="0 0 24 24"
                      >
                        <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                  )}
                  <div className="text-left lg:text-left">
                    <h4
                      className="font-serif text-lg leading-tight mb-1"
                      style={{ fontFamily: "'Fraunces', 'Jost', serif" }}
                    >
                      {member.name}
                    </h4>
                    <p
                      className="text-xs text-[var(--secondaryColor)] font-medium mb-2"
                      style={{ fontFamily: "'Jost', sans-serif" }}
                    >
                      {member.role}
                    </p>
                    {member.bio && (
                      <p
                        className="text-sm leading-relaxed max-w-48 text-[color-mix(in_srgb,var(--primaryColor)_75%,white)]"
                        style={{ fontFamily: "'Jost', sans-serif" }}
                      >
                        {member.bio}
                      </p>
                    )}
                  </div>
                </figure>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default OurTeam;
