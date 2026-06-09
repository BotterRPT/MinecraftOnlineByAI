import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import type { NextPage } from 'next';
import LandingPage from '@components/LandingPage';

const Home: NextPage = () => {
  return (
    <>
      <Head>
        <title>Minecraft Online By ZkyTheAI</title>
        <meta name="description" content="Play Minecraft directly in your browser with WASM technology" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" href="/favicon.ico" />
        <link href="https://fonts.googleapis.com/css2?family=Inconsolata:wght@400;700&display=swap" rel="stylesheet" />
      </Head>
      <LandingPage />
    </>
  );
};

export default Home;
