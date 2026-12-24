import { MessageCircleHeart } from "lucide-react";

function Tower({ x }: { x: number }) {
  return (
    <g
      transform={`translate(${x},0)`}
      stroke="#dd9a66"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d="M0 80V22M-3 71V48h6v23M-6 91V66H6v25" fill="#ffedcd" />
      <path
        fill="#fbd5a7"
        d="M-25 368V174h3v-29h4v-26h4v-17h4V90h4V76H6v14h4v12h4v17h4v26h4v29h3v194Z"
      />
      <path
        fill="#ffedd1"
        d="M-16 368V156h3v-28h4v-21h4V91H4v19h4v18h3v28h3v212"
      />
      {Array.from({ length: 45 }, (_, i) => {
        const y = 81 + i * 6,
          w =
            y < 90
              ? 7
              : y < 103
                ? 11
                : y < 119
                  ? 15
                  : y < 145
                    ? 19
                    : y < 173
                      ? 23
                      : 26;
        return <path key={y} d={`M${-w} ${y}h${w * 2}`} />;
      })}
      <path d="M0 93v262M-10 142v206M10 142v206" opacity=".5" />
    </g>
  );
}

function Skyline() {
  return (
    <svg aria-hidden="true" viewBox="0 0 870 456" className="sky">
      <defs>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffe7b1" />
          <stop offset="1" stopColor="#ffc686" stopOpacity=".2" />
        </linearGradient>
        <g id="cloud" fill="#fffaf0" stroke="#f5d7af" strokeWidth="1.4">
          <path d="M0 32q4-12 21-10 8-25 34-14 27-23 45 10 21-4 30 14Z" />
          <path d="M28 40h64" strokeLinecap="round" />
        </g>
        <g id="trees">
          <circle r="54" />
          <circle cx="49" cy="-15" r="39" />
          <circle cx="100" cy="3" r="47" />
          <circle cx="141" cy="-10" r="32" />
          <circle cx="191" cy="9" r="50" />
        </g>
      </defs>
      <circle cx="422" cy="306" r="268" fill="url(#sun)" />
      <use href="#cloud" x="602" y="102" />
      <use href="#cloud" x="58" y="261" />
      <use
        href="#cloud"
        x="332"
        y="106"
        transform="translate(-103,-22) scale(.8)"
      />
      <path
        fill="#fce6c6"
        d="M15 456V377h55v-59h43v34h22v-65h29v-37h24v80h18v-18h32v20h141v-54h141v22h68v-86h12v-13h19v14h10v84h12v-53h31v24h48v40h10v-67h34v60h13v-70h25v-18h6v18h8v116h20v-45h24v130Z"
      />
      <g opacity=".77">
        <g transform="translate(575 108) scale(.84)">
          <Tower x={63} />
          <Tower x={151} />
          <path
            d="M88 222h38v9H88zm0 49 19-40 19 40"
            strokeWidth="2.5"
            stroke="#df9f72"
            fill="#ffe0b8"
          />
        </g>
        <g
          transform="translate(199 145)"
          stroke="#e1a36f"
          strokeWidth="1.8"
          fill="#ffddb0"
        >
          <path d="M0 4v73M-3 62V40h6v22m-11 9V62H8v9m-16 34-4 170h24L8 105" />
          <path d="M-10 108q-15-9-15-26l5-10h40l5 10q0 17-15 26Z" />
          <path d="M-23 90h46M-27 82h54M-18 99h36M-16 116h32M-3 119l-4 190" />
        </g>
        <path
          fill="#f9cea4"
          d="M99 456V372h29v-21h15v-33h26v48h51v-69l13-21 12 21v76h41v-35h242v-17h24v-41h24v37h26v31h43v-32h25v47h31v-68h17v-20h10v20h8v70h23v-40h36v38h42v63V456Z"
        />
        <g fill="#fbd5a4">
          <use href="#trees" x="130" y="449" />
          <use href="#trees" x="586" y="432" />
        </g>
        <g fill="#efb989">
          <use href="#trees" x="205" y="471" />
          <use href="#trees" x="673" y="466" />
        </g>
      </g>
      <g stroke="#d9a36e" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M107 222q9-2 15 5 1-8 11-11m4-20q7-1 10 3 2-6 9-7M733 134q10 0 14 6 2-9 13-12" />
      </g>
    </svg>
  );
}
export function Scene({
  hello,
  onHello,
}: {
  hello: string;
  onHello: () => void;
}) {
  return (
    <div className="scene">
      <Skyline />
      <img src="/aina.png" className="aina" alt="Aina" />
      <button className="greeting" onClick={onHello}>
        {hello}
        <MessageCircleHeart size={21} aria-hidden />
      </button>
      <svg className="rays" viewBox="0 0 70 80" fill="none" aria-hidden>
        <path
          d="M9 25 14 4m10 36 26-23m-16 39 27-5"
          stroke="#ec8d36"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
