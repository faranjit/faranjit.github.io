---
title: The appetite of a monkey
summary: I never finished my side projects. Was it time, motivation, or something else the whole time?
date: 2027-01-02
topic: not-tech
---

At university, my favorite courses were the hardware ones, and they were also the ones where I got my best grades. I loved logic circuits. Until my last year I had hardly written any real code, and honestly, I didn't think I could.

Then one course had a project, and I had to build a real system in a short time. I made a patient management system for a clinic with PHP and MySQL. It was very simple, but it worked, and I loved making it.

After that I joined a company that built Windows Phone apps, and I did some Android there too. Over the years I changed jobs many times. I built mobile apps, and I built backends with .NET and Java. But I always wanted to make my own things as well.

So I kept starting projects, and I kept leaving them half done.

## The movie site

More than ten years ago, I got tired of wasting time choosing a movie. So I built a site that suggested a completely random one, and I called it AlektaMovik. My friends liked it, and it even had some users.

I had a long list of features I wanted to add. But either I had no time, or I had already lost my motivation. Nothing dramatic happened at the end. I shut down the server on DigitalOcean, and later I didn't renew the domain.

Years later I used the same name again, this time for a collection app. It received many downloads, and I was proud of some of the work in its backend. But again I had a long list of features in my head, and slowly I had less time and less motivation. I closed that one too.

## It kept happening

There were many others, almost every one in a different language.

About a year and a half ago I got curious about AI observability, and I started to build "the most beautiful" trace viewer. I called it [AccordKit](https://docs.accordkit.dev/). I got quite far with it, but I already had a list of new features for the tracer and the viewer, and after those I wanted to build another product on top of them. I seemed very excited about all of it. But it was a sandcastle, and one small wave was enough to take it away. That wave was an interview. A company rejected me because I didn't have enough Kubernetes and cloud experience, so I left AccordKit and started [jobplane](https://github.com/faranjit/jobplane), a system that runs jobs on Kubernetes.

I really liked jobplane, and I worked on it for a long time. Then I started to say "let me add this too, and that one as well". The plan grew and grew, and one day I stopped working on it.

## What I was really looking for

For a long time I hid behind the same two excuses: no time and no motivation. But when I put these projects next to each other, I see the same thing every time. The list of features got longer, and I got further away from the end.

I also noticed that finishing was never really my goal, and neither was making money. What I loved was the feeling of learning something new. Maybe that is why the lists kept growing.

There is nothing wrong with being curious, but it has a price. I have touched many things, and I still don't feel that I know any of them all the way down.

In Turkish we call this "maymun iştahlı", to have the appetite of a monkey. You take one bite and then you reach for the next fruit.

## One thing, for longer
These days I'm trying to keep that appetite under control. I spent a long time thinking about what I actually want to go deep into, and what kind of work I want my name to be known for. My first answer was databases and distributed systems, the kind of engineering companies like PlanetScale do. That is why I started [pgshard](https://github.com/faranjit/pgshard) last summer, a proxy that sits between an application and Postgres, to learn how databases really work inside.

AI came into it later. It's becoming part of almost every serious system now. In the past, realizing that would have made me drop pgshard and start a new AI project from scratch. This time I didn't leave. I kept building pgshard and added a governance layer to it, so the same proxy now controls what an AI agent is allowed to do in Postgres and keeps a record of it.

It is not finished either, and of course I have a long list of ideas for it too. So I set two rules for myself. When a new idea comes, I write it in a file called `ideas.md`, and I go back to what I was doing. And even though I use AI tools every day, I write the code in this project myself. AI makes it way too easy to start a new shiny thing in a weekend, which is what I am trying to break.

At some point in this project I was looking at the raw bytes that a client sends to the database, trying to understand what each of them means. It reminded me of those logic circuits. Maybe my interests didn't change as often as my projects did. Maybe I always wanted to know what happens one level below, and I kept looking for it in new places.

I don't know if I will finish this one. But for the first time I'm not curious about the next project. I'm curious about how deep this one goes.