export const cv = {
  name: 'Jacob Frusher',
  email: 'jacob@frusher.co.uk',
  linkedin: 'https://www.linkedin.com/in/jacob-frusher-44333124b/',
  github: 'https://github.com/JFrusher',
  education: {
    title: 'MEng Mechanical with Biomedical Engineering',
    place: 'University of Southampton',
    dates: '2023 to 2028',
    detail: 'Dissertation on a PBPK-ABM tumour model: 95%, best poster in cohort.',
  },
  experience: {
    title: 'Process engineering placement (OSAT)',
    place: 'Custom Interconnect',
    dates: 'June 2026 to June 2027',
  },
  projects: [
    { name: 'EMGine', url: 'https://github.com/JFrusher/EMGine', about: 'Live muscle-signal processing that drives a prosthetic hand. Python, PyQt6.' },
    { name: 'PBPK-ABM tumour model', url: 'https://github.com/JFrusher/PBPK-ABM-thesis', about: 'Drug transport through the body joined to an agent-based tumour. C++, MATLAB.' },
    { name: 'Satchel', url: 'https://github.com/JFrusher/dtn-medical-mesh', about: 'Encrypted clinical messages for sites with no internet, carried by passing vehicles. Emulated only so far. Python.' },
    { name: 'Knotwork', url: 'https://knotwork.frusher.co.uk', about: 'Free, open source wedding planner. TypeScript, Next.js, Supabase.' },
    { name: 'Port Skylines', url: 'https://github.com/JFrusher/PortSkylines', about: 'Container port simulation game. Godot 4.' },
    { name: 'Threadline', url: 'https://github.com/JFrusher/Threadline', about: 'Quality management as code for medical device software. Python.' },
    { name: 'CathSim', url: 'https://github.com/JFrusher/CathSim', about: 'Catheter trainer built on an elastic rod solver. Python.' },
  ],
};
