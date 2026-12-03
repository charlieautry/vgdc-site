'use client';

import { useState, useMemo, useSyncExternalStore } from 'react';
import { events, Event } from './data/events';
import { importantEvents } from './data/importantEvents';
import settings from '@/content/settings.json';
import Img from './components/Img';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, FreeMode } from 'swiper/modules';

import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/free-mode';

const parseLocalDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

// Times are a free-text CMS field, so be forgiving: "5:30 PM", "5:30pm",
// "5 PM", "17:30" all work. The fall kickoff went in as "5:30" with no AM/PM,
// which used to count as 5:30 in the morning and drop the event off the page
// that morning. Club stuff doesn't happen at dawn, so a bare 1-11 means PM.
// Returns null if it can't make sense of it.
const parseTime = (timeStr: string): { hours: number; minutes: number } | null => {
  const match = timeStr.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(?:([ap])\.?m\.?)?$/i);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const period = match[3]?.toLowerCase();
  if (period === 'p' && hours !== 12) hours += 12;
  else if (period === 'a' && hours === 12) hours = 0;
  else if (!period && hours >= 1 && hours <= 11) hours += 12;
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
};

// a time we can't read counts as the whole day, so a typo can't hide an event early
const getEventEndDateTime = (event: Event): Date => {
  const d = parseLocalDate(event.endDate || event.date);
  const t = event.endTime ? parseTime(event.endTime) : null;
  if (t) d.setHours(t.hours, t.minutes, 0, 0);
  else d.setHours(23, 59, 59, 999);
  return d;
};

const getEventStartDateTime = (event: Event): Date => {
  const d = parseLocalDate(event.date);
  const t = event.time ? parseTime(event.time) : null;
  d.setHours(t?.hours ?? 0, t?.minutes ?? 0, 0, 0);
  return d;
};

const isHappeningNow = (event: Event, now: number): boolean =>
  getEventStartDateTime(event).getTime() <= now && getEventEndDateTime(event).getTime() >= now;

// The page is prerendered at build time, and the first render in the browser
// has to match that HTML. So render with the build time first, then switch to
// the visitor's clock right after hydration. Otherwise an event that ended
// since the last build (or one that's LIVE) causes a hydration mismatch.
const builtAt = Number(process.env.NEXT_PUBLIC_BUILT_AT ?? 0);
const loadedAt = Date.now();
const noopSubscribe = () => () => {};
const useNow = () => useSyncExternalStore(noopSubscribe, () => loadedAt, () => builtAt);

export default function Home() {
  const [currentEvent, setCurrentEvent] = useState(0);
  const [showGrid, setShowGrid] = useState(false);

  const now = useNow();
  const upcomingEvents = useMemo(
    () => events.filter(event => event.date && getEventEndDateTime(event).getTime() >= now),
    [now],
  );

  const nextEvent = () => {
    setCurrentEvent((prev) => (prev + 1) % importantEvents.length);
  };

  const prevEvent = () => {
    setCurrentEvent((prev) => (prev - 1 + importantEvents.length) % importantEvents.length);
  };

  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
  };

  return (
    <main className="min-h-screen pb-8 bg-gray-900 text-white">
      {/* Leaderboard Image */}
      <div className="relative bg-gradient-to-b from-gray-700/50 via-gray-800/30 to-transparent">
        {/* the banner is the page title, so it's the h1 */}
        <h1>
          <Img
            src="/images/leaderboard.png"
            alt="OSU Video Game Development Club"
            className="w-full"
            fetchPriority="high"
          />
        </h1>
      </div>

      {/* Scrolling Banner */}
      {settings.bannerEnabled && (
        <a
          href={settings.bannerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="block mb-8 overflow-hidden bg-red-600 py-3 hover:bg-red-700 transition-colors cursor-pointer"
        >
          <div className="animate-scroll whitespace-nowrap">
            {Array.from({ length: 10 }).map((_, i) => (
              <span key={i} className="text-xl font-bold mx-8">{settings.bannerText}</span>
            ))}
          </div>
        </a>
      )}

      <div className="max-w-7xl mx-auto px-8">
        {/* Important Event Carousel */}
        <section className="mb-6">
          <div className="bg-gray-800 p-4 rounded-lg border border-gray-700 relative">
            <div className="text-center">
              {importantEvents[currentEvent].image && (
                <div className="mb-6 rounded-lg overflow-hidden max-w-4xl mx-auto">
                  <Img
                    src={importantEvents[currentEvent].image}
                    alt={importantEvents[currentEvent].title}
                    sizes="(min-width: 960px) 896px, calc(100vw - 6rem)"
                    className="w-full h-auto object-contain"
                  />
                </div>
              )}
              <div className="text-sm mb-2">{importantEvents[currentEvent].date}</div>
              <h3 className="text-3xl font-bold mb-4">{importantEvents[currentEvent].title}</h3>
              <p>
                {importantEvents[currentEvent].description}
                {importantEvents[currentEvent].link && (
                  <>
                    {' '}
                    <a 
                      href={importantEvents[currentEvent].link} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="text-blue-400 hover:text-blue-300 underline"
                    >
                      {importantEvents[currentEvent].linkText}
                    </a>
                  </>
                )}
              </p>
              
              <div className="flex justify-center items-center gap-4 mt-6">
                <button
                  onClick={prevEvent}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-700 transition-all hover:bg-gray-600 active:bg-gray-600 pointer-coarse:h-11 pointer-coarse:w-11"
                  aria-label="Previous event"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                {/* the button is a big invisible hit area, the visible dot is the span */}
                <div className="flex">
                  {importantEvents.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentEvent(index)}
                      className="flex h-11 items-center px-1 pointer-coarse:px-2"
                      aria-label={`Go to event ${index + 1}`}
                      aria-current={index === currentEvent ? 'true' : undefined}
                    >
                      <span
                        className={`block h-2 rounded-full transition-all ${
                          index === currentEvent ? 'w-8 bg-gray-400' : 'w-2 bg-gray-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                
                <button
                  onClick={nextEvent}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-700 transition-all hover:bg-gray-600 active:bg-gray-600 pointer-coarse:h-11 pointer-coarse:w-11"
                  aria-label="Next event"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Events Grid */}
        <section className="mb-16">
          {upcomingEvents.length === 0 ? (
            <p className="rounded-lg bg-gray-800 px-6 py-8 text-center text-gray-400">
              No upcoming events posted yet. Check Discord or GroupMe for the latest.
            </p>
          ) : (
            <>
              <div className="flex justify-end mb-4">
                <button
                  onClick={() => setShowGrid(!showGrid)}
                  className="flex h-11 min-w-11 items-center justify-center rounded-lg bg-gray-800 px-4 transition-all hover:bg-gray-700 active:bg-gray-700"
                  aria-label={showGrid ? 'Show Scroll View' : 'Show Grid View'}
                >
                  {!showGrid ? (
                    <svg className="w-5 h-5 rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  )}
                </button>
              </div>

              {!showGrid ? (
                <Swiper
                  modules={[Navigation, FreeMode]}
                  navigation
                  freeMode
                  spaceBetween={24}
                  slidesPerView="auto"
                  className="!px-1 !py-2"
                  style={{
                    '--swiper-navigation-color': '#fff',
                    '--swiper-navigation-size': '20px',
                  } as React.CSSProperties}
                >
                  {upcomingEvents.map((event, index) => {
                    const happening = isHappeningNow(event, now);
                    return (
                    <SwiperSlide key={index} className="!w-80 !h-auto">
                      <div className={`bg-gray-800 rounded-lg overflow-hidden hover:bg-gray-750 transition-all p-6 h-full flex flex-col ${happening ? 'ring-2 ring-green-500' : ''}`}>
                        <div className="flex items-center gap-2 mb-3">
                          {happening && (
                            <span className="bg-green-600 px-2 py-1 rounded text-xs font-bold animate-pulse">LIVE</span>
                          )}
                          <span className="bg-gray-600 px-2 py-1 rounded text-xs font-bold">{event.type}</span>
                          <span className="text-sm text-gray-400">
                            {event.time}
                            {event.endTime && ` - ${event.endTime}`}
                          </span>
                        </div>
                        <h3 className="text-xl font-bold mb-2">{event.title}</h3>
                        <p className="text-sm text-gray-400 mb-3">
                          {formatDate(event.date)}
                          {event.endDate && ` - ${formatDate(event.endDate)}`}
                        </p>
                        {event.location && (
                          <p className="text-sm text-gray-400 mb-3">{event.location}</p>
                        )}
                        <p className="text-sm text-gray-300 flex-1">{event.desc}</p>
                      </div>
                    </SwiperSlide>
                    );
                  })}
                </Swiper>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {upcomingEvents.map((event, index) => {
                    const happening = isHappeningNow(event, now);
                    return (
                    <div key={index} className={`bg-gray-800 rounded-lg overflow-hidden hover:bg-gray-750 transition-all p-6 flex flex-col ${happening ? 'ring-2 ring-green-500' : ''}`}>
                      <div className="flex items-center gap-2 mb-3">
                        {happening && (
                          <span className="bg-green-600 px-2 py-1 rounded text-xs font-bold animate-pulse">LIVE</span>
                        )}
                        <span className="bg-gray-600 px-2 py-1 rounded text-xs font-bold">{event.type}</span>
                        <span className="text-sm text-gray-400">
                          {event.time}
                          {event.endTime && ` - ${event.endTime}`}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold mb-2">{event.title}</h3>
                      <p className="text-sm text-gray-400 mb-3">
                        {formatDate(event.date)}
                        {event.endDate && ` - ${formatDate(event.endDate)}`}
                      </p>
                      {event.location && (
                        <p className="text-sm text-gray-400 mb-3">{event.location}</p>
                      )}
                      <p className="text-sm text-gray-300 flex-1">{event.desc}</p>
                    </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}