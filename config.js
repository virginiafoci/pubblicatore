// Configurazione del pannello Pubblicatore.
// La chiave "anon" è pubblica per natura: i dati sono protetti dal login e dalle regole RLS.
window.CONFIG = {
  SUPABASE_URL: "https://xansmelmgvrqcivuzlzr.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhhbnNtZWxtZ3ZycWNpdnV6bHpyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ0NjE4MzksImV4cCI6MjExMDAzNzgzOX0.qs3oTVChw5CwZCVrzCW4qSFZZh7uWfi3-YfRUrXZV_U",
};

// Copia di riserva della libreria Supabase (05/12/2026): si carica sempre, prima del CDN.
// Se il CDN jsdelivr non risponde o viene bloccato, Aura funziona lo stesso.
document.write('<script src="https://xansmelmgvrqcivuzlzr.supabase.co/storage/v1/object/public/media/vendor/supabase-js-2.120.0.js"><\/script>');
