const GOOGLE_MAPS_KEY_PLACEHOLDER = 'GOOGLE_MAPS_API_KEY_NOT_CONFIGURED';

module.exports = ({ config }) => {
  const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

  return {
    ...config,
    android: {
      ...config.android,
      config: {
        ...config.android?.config,
        googleMaps: {
          ...config.android?.config?.googleMaps,
          apiKey: googleMapsApiKey || GOOGLE_MAPS_KEY_PLACEHOLDER,
        },
      },
    },
    extra: {
      ...config.extra,
      googleMapsApiKeyConfigured: Boolean(googleMapsApiKey),
    },
  };
};
