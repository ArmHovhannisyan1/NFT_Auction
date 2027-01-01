"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CreateCollectionForm } from '@/components/CreateCollectionForm';
import { ExistingCollectionSelector } from '@/components/ExistingCollectionSelector';
import { MintNftButton } from '@/components/MintNftButton';
import { MintSuccessImage } from '@/components/MintSuccessImage';
import { useAccount, useChainId, useConfig, useWriteContract } from 'wagmi';
import { nftFactoryAbi } from '@/constants/abis/nftFactoryabi';
import { chainToContract } from '@/constants/contractAddresses';
import { readContract, waitForTransactionReceipt } from '@wagmi/core';
import { decodeEventLog, isAddress, type Address } from 'viem';
import { createNftAbi } from '@/constants/abis/createNftAbi';

type GalleryNft = { collection: Address; tokenId: bigint; image: string };

export default function MintPage() {
  const [isPendingForCollection, setIsPendingForCollection] = useState(false);
  const [isPendingForMinting, setIsPendingForMinting] = useState(false);
  const [mode, setMode] = useState<'create' | 'select'>('create');
  const [currentCollection, setCurrentCollection] = useState<Address | ''>('');
  const [collectionNfts, setCollectionNfts] = useState<GalleryNft[]>([]);
  const [latestMintedNft, setLatestMintedNft] = useState<string | null>(null);
  const [isLoadingNfts, setIsLoadingNfts] = useState<boolean>(false);

  const [userCollections, setUserCollections] = useState<readonly Address[]>([]);
  const [collectionName, setCollectionName] = useState<string>('');
  const [collectionSymbol, setCollectionSymbol] = useState<string>('');

  const { writeContractAsync } = useWriteContract();
  const chainId = useChainId();
  const { address, isConnected } = useAccount();
  const config = useConfig();

  const nftFactoryAddress = chainToContract[chainId]["nftFactory"];

  const handleGettingCollections = async (userAddress: Address) => {
    return await readContract(config, {
      abi: nftFactoryAbi,
      address: nftFactoryAddress,
      functionName: "getUsersCollection",
      args: [userAddress]
    });
  }

  useEffect(() => {
    const fetchCollections = async () => {
      if (isConnected && address) {
        try {
          const collections = await handleGettingCollections(address);
          if (collections) {
            // 2. Pass it directly now that types match perfectly
            setUserCollections(collections);
          }
        } catch (error) {
          console.error("Failed to fetch collections:", error);
        }
      }
    };

    fetchCollections();
  }, [address, isConnected]);

  useEffect(() => {
    const fetchNameAndSymbol = async () => {
      if (!currentCollection) {
        setCollectionName("");
        setCollectionSymbol('');
        return;
      }
      try {
        const [nameVal, symbolVal] = await Promise.all([
          readContract(config, {
            abi: createNftAbi,
            address: currentCollection,
            functionName: "name",
          }),
          readContract(config, {
            abi: createNftAbi,
            address: currentCollection,
            functionName: "symbol"
          })
        ])
        setCollectionName(nameVal as string)
        setCollectionSymbol(symbolVal as string)
      } catch (error) {
        console.error("ERROR fetchin name and symbol", error);
        setCollectionName('');
        setCollectionSymbol('');
      }
    }
    fetchNameAndSymbol();
  }, [currentCollection, config])

  const handleCreate = async (name: string, symbol: string) => {
    if (!chainId) return;
    setIsPendingForCollection(true);
    try {
      const txHash = await writeContractAsync({
        abi: nftFactoryAbi,
        address: nftFactoryAddress,
        functionName: "createCollection",
        args: [name, symbol]
      });
      console.log("Tx hash: ", txHash);

      const receipt = await waitForTransactionReceipt(config, {
        hash: txHash
      });
      console.log(receipt);
      // 1. Find the log emitted by the factory contract
      const factoryLog = receipt.logs.find(
        (log) => log.address.toLowerCase() === nftFactoryAddress.toLowerCase()
      );

      if (factoryLog) {
        try {
          // 2. Decode the log using the ABI
          const decoded = decodeEventLog({
            abi: nftFactoryAbi,
            data: factoryLog.data,
            topics: factoryLog.topics,
          });

          // 3. Access the parameters from decoded.args
          // Type definition automatically matches your event parameters!
          const newestCollectionAddress = decoded.args.nftAddress;
          console.log("Collection deployed at:", newestCollectionAddress);
          if (newestCollectionAddress) {
            setUserCollections((prev) => [...prev, newestCollectionAddress]);
            setCurrentCollection(newestCollectionAddress);
          }
          setMode('select');
        } catch (error) {
          console.error("Failed to decode contract event log:", error);
        }
      }
    } catch (error) {
      console.error("Error: ", error);
    } finally {
      setIsPendingForCollection(false);
    }
  };

  const handleSelect = (address: string) => {
    setCurrentCollection(isAddress(address) ? address : '');
  };

  useEffect(() => {
    const fetchAllNftsForCollection = async (collectionAddress: Address | '') => {
      if (!collectionAddress) {
        setCollectionNfts([]);
        setLatestMintedNft(null);
        return;
      }
      setIsLoadingNfts(true);
      setLatestMintedNft(null);
      try {
        const tokenQuan = await readContract(config, {
          abi: createNftAbi,
          address: collectionAddress,
          functionName: 'getTokenCounter',
          args: []
        })
        console.log(tokenQuan);

        let i;
        const images: GalleryNft[] = [];
        /* bigint error fix (tokenQuan - bigint, i - number) should be ES2020 in tsconfig.json */
        for (i = 0n; i < tokenQuan; i++) {
          const tokenUriResult = await readContract(config, {
            abi: createNftAbi,
            address: collectionAddress,
            functionName: 'tokenURI',
            args: [i]
          })
          const base64 = tokenUriResult.split(',')[1]
          const jsonString = window.atob(base64)
          const metadata = JSON.parse(jsonString)
          images.push({ collection: collectionAddress, tokenId: i, image: metadata.image });
        }
        setCollectionNfts(images)
      } catch (error) {
        console.error("Error: Failed to fetch NFTs", error)
      } finally {
        setIsLoadingNfts(false);
      }
    }
    fetchAllNftsForCollection(currentCollection)
  }, [currentCollection, config])

  const handleMint = async () => {
    if (!currentCollection) return;
    setIsPendingForMinting(true);
    try {
      const txHash = await writeContractAsync({
        abi: createNftAbi,
        address: currentCollection,
        functionName: 'mintNft',
        args: []
      })

      const receipt = await waitForTransactionReceipt(config, {
        hash: txHash
      });
      console.log(receipt);

      let tokenId: bigint | undefined;
      for (const log of receipt.logs) {
        if (log.address.toLowerCase() === currentCollection.toLowerCase()) {
          try {
            const decoded = decodeEventLog({
              abi: createNftAbi,
              data: log.data,
              topics: log.topics
            });
            // Make sure we only capture and break when we get the correct event!
            if (decoded.eventName === 'CreateNft__NFTMinted') {
              console.log("Successfully decoded NFT Minted event!", decoded);
              tokenId = decoded.args.tokenNumber;
              break;
            }
          } catch (e) {
            console.log(`Failed to decode log:`, e);
          }
        }
      }

      if (tokenId === undefined) {
        throw new Error("Could not find tokenId in transaction logs");
      }
      const mintedTokenId = tokenId;

      const tokenUriResult = await readContract(config, {
        abi: createNftAbi,
        address: currentCollection,
        functionName: 'tokenURI',
        args: [tokenId]
      })

      const base64 = tokenUriResult.split(',')[1]
      const jsonString = window.atob(base64)
      const metadata = JSON.parse(jsonString)
      setLatestMintedNft(metadata.image);
      setCollectionNfts((prev) => [...prev, { collection: currentCollection, tokenId: mintedTokenId, image: metadata.image }]);
    }
    catch (error) {
      console.error("Error:", error)
    } finally {
      setIsPendingForMinting(false);
    }
  }


  return (
    <main className="shell pb-16">

      {/* 2. Full-Page Loading Overlay Spinner */}
      {isPendingForCollection && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px] transition-opacity duration-300">
          <div className="flex flex-col items-center space-y-4 p-6 bg-neutral-900/90 rounded-2xl shadow-xl border border-neutral-800">
            {/* Tailwind CSS CSS-only Animated Spinner */}
            <div className="w-12 h-12 border-4 border-rule border-t-clay rounded-full animate-spin"></div>
            <p className="text-white font-medium text-sm animate-pulse">
              Deploying collection on-chain...
            </p>
          </div>
        </div>
      )}

      {isPendingForMinting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px] transition-opacity duration-300">
          <div className="flex flex-col items-center space-y-4 p-6 bg-neutral-900/90 rounded-2xl shadow-xl border border-neutral-800">
            <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
            <p className="text-white font-medium text-sm animate-pulse">
              Minting your unique NFT on-chain...
            </p>
          </div>
        </div>
      )}

      <header className="border-b border-rule pb-7 pt-10 sm:pb-9 sm:pt-14">
        <h1 className="display-title">Mint an NFT</h1>
        <p className="mt-3 text-muted">Create a collection or mint into one you already own on Sepolia.</p>
      </header>

      <div className="mt-7 grid items-start gap-5 sm:mt-9 md:grid-cols-[14rem_minmax(0,1fr)] md:gap-8">
        <div role="group" aria-label="Minting options" className="grid grid-cols-2 gap-2 md:grid-cols-1">
          <button type="button"
            onClick={() => setMode('create')}
            aria-pressed={mode === 'create'}
            disabled={isPendingForCollection || isPendingForMinting}
            className="min-h-12 rounded-sm border border-rule px-3 py-3 text-left text-sm font-semibold transition-colors hover:bg-white/50 aria-pressed:border-pine aria-pressed:bg-pine aria-pressed:text-white sm:px-4">
            New collection
          </button>
          <button type="button"
            onClick={() => setMode('select')}
            aria-pressed={mode === 'select'}
            disabled={isPendingForCollection || isPendingForMinting}
            className="min-h-12 rounded-sm border border-rule px-3 py-3 text-left text-sm font-semibold transition-colors hover:bg-white/50 aria-pressed:border-pine aria-pressed:bg-pine aria-pressed:text-white sm:px-4">
            Existing collection
          </button>
        </div>

        <div className="min-w-0">
          <section className="rounded-sm border border-rule bg-[#fcfbf6] p-5 sm:p-8" aria-labelledby="mint-options-title">
            <h2 id="mint-options-title" className="font-display text-3xl leading-tight">
              {mode === 'create' ? 'Create a collection' : 'Mint into a collection'}
            </h2>
            {!isConnected && <p className="mt-2 text-sm text-muted">Connect your wallet to get started.</p>}
            {mode === 'create' ? (
              <CreateCollectionForm onCreate={handleCreate} />
            ) : (
              <>
                <ExistingCollectionSelector
                  collections={userCollections}
                  onSelect={handleSelect}
                  value={currentCollection}
                  name={collectionName}
                  symbol={collectionSymbol}
                />
                {currentCollection && (
                  <MintNftButton onMint={handleMint} disabled={isPendingForCollection || isPendingForMinting} />
                )}
              </>
            )}
          </section>

          {mode === 'select' && currentCollection && (
            <section className="mt-8 border-t border-rule pt-6" aria-labelledby="collection-gallery-title">
              <h2 id="collection-gallery-title" className="mb-4 font-display text-3xl">Collection gallery</h2>
              {isLoadingNfts ? (
                <p role="status" className="py-7 text-sm text-muted">Loading collection NFTs…</p>
              ) : collectionNfts.some(nft => nft.collection === currentCollection) ? (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
                  {collectionNfts.filter(nft => nft.collection === currentCollection).map(nft => (
                    <Link key={nft.tokenId.toString()} href={`/sell/${nft.collection}/${nft.tokenId}`}
                      aria-label={`List NFT #${nft.tokenId}`}
                      className="overflow-hidden rounded-sm border border-rule bg-[#fcfbf6] hover:border-pine hover:underline">
                      {/* NFT metadata contains on-chain image data URIs. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={nft.image} alt={`NFT #${nft.tokenId}`} className="aspect-square w-full object-cover" />
                      <div className="px-3 py-2.5 text-sm font-semibold">NFT #{nft.tokenId.toString()}</div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="rounded-sm border border-dashed border-rule px-5 py-7 text-sm text-muted">
                  No NFTs minted in this collection yet.
                </p>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Post-Mint Success Modal Display */}
      {latestMintedNft && (
        <MintSuccessImage imageUrl={latestMintedNft} onClose={() => setLatestMintedNft(null)} />
      )}
    </main>
  );
}
