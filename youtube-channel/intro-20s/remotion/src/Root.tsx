import React, {useEffect, useState} from 'react';
import {Composition, staticFile, useDelayRender} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Intro20s} from './Intro20s';
import './styles.css';

const IntroWithFont: React.FC = () => {
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender('Loading Noto Arabic'));

  useEffect(() => {
    loadFont({
      family: 'NotoArabic',
      url: staticFile('fonts/NotoSansArabic-ExtraBold.ttf'),
      weight: '800',
    })
      .then(() => continueRender(handle))
      .catch((error) => cancelRender(error));
  }, [handle, continueRender, cancelRender]);

  return <Intro20s />;
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="InternetBlackout20s"
      component={IntroWithFont}
      durationInFrames={600}
      fps={30}
      width={1280}
      height={720}
      defaultProps={{}}
    />
  );
};
